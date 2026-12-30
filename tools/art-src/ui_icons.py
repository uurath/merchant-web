"""Merchant UI icons, 16x16 pixel art in the house palette (from Jacob, Dec 2 2026: Tier 3, replace the emoji).
Run: python3 tools/art-src/ui_icons.py [--sheet FILE | --check]
Writes art/ui/<name>.png and src/v21/ui-icons.js (data URIs, so the single-file build needs no extra files); --sheet FILE also
writes the 8x review sheet there. docs/ui-icons-sheet.png is redrawn on main after each merge (the Latest build workflow runs
--sheet-only docs/ui-icons-sheet.png, which writes nothing else), so a PR never commits it (Dec 13 2026). Every icon is drawn pixel by pixel below; '.' is transparent.
Light from the top left, 1 px warm-black outline, colours from the shared palette in pixelkit.py."""
import os, sys, base64, io, json
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import RAMPS, OUTLINE, palette

K = {'k': OUTLINE}
for ch, (r, i) in {
    'Y': ('gold', 4), 'G': ('gold', 3), 'g': ('gold', 2), 'o': ('gold', 1),
    'W': ('steel', 4), 'S': ('steel', 3), 's': ('steel', 2), 'd': ('steel', 1),
    'P': ('red', 4), 'R': ('red', 3), 'r': ('red', 2), 'm': ('red', 1),
    'C': ('blue', 4), 'B': ('blue', 3), 'b': ('blue', 2), 'n': ('blue', 1),
    'T': ('wood', 3), 't': ('wood', 2), 'w': ('wood', 1),
    'L': ('green', 4), 'E': ('green', 3), 'e': ('green', 2), 'f': ('green', 1),
    'V': ('violet', 4), 'U': ('violet', 3), 'u': ('violet', 2), 'v': ('violet', 1),
    'X': ('parch', 4), 'x': ('parch', 3), 'p': ('parch', 2), 'q': ('parch', 1),
    'N': ('necro', 4), 'Z': ('necro', 3), 'z': ('necro', 2),
    'H': ('fire', 4), 'h': ('fire', 3), 'j': ('fire', 2), 'F': ('fire', 1),
    'I': ('holy', 4), 'i': ('holy', 3),
    'A': ('skin', 3), 'a': ('skin', 2), 'c': ('skin', 1),
    'D': ('stone', 3), 'l': ('stone', 2), 'y': ('stone', 1),
}.items(): K[ch] = RAMPS[r][i]

ICONS = {}
def icon(name, rows):
    rows = [r for r in rows.strip('\n').split('\n')]
    rows = [r.strip() for r in rows]
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), (name, [len(r) for r in rows])
    ICONS[name] = rows

# Attack: a sword point up and right, gold crossguard.
icon('atk', '''
.............kkk
............kWWk
...........kWSdk
..........kWSdk.
.........kWSdk..
..kk....kWSdk...
.kGok..kWSdk....
.kgGokkWSdk.....
..kogGWSdk......
...kogGdk.......
...ktkogGk......
..ktwk.koGk.....
.ktwk...kok.....
kYGk.....k......
kgok............
.kk.............''')

# Health: a red heart.
icon('hp', '''
................
..kkkk....kkkk..
.kPRrrk..kRrrrk.
kPRrrrrkkRrrrrmk
kRRrrrrrrrrrrrmk
kRrrrrrrrrrrrrmk
kRrrrrrrrrrrrmmk
.krrrrrrrrrrrmk.
..krrrrrrrrrmk..
...krrrrrrrmk...
....krrrrrmk....
.....krrrmk.....
......krmk......
.......kk.......
................
................''')

# Armor: a steel heater shield with a blue field.
icon('armor', '''
................
.kkkkkkkkkkkkkk.
.kWWWSSSSSSSSdk.
.kWCCBBBBBBbsdk.
.kSCBBBBBBbbsdk.
.kSBBBBBBbbbsdk.
.kSBBBBBbbbbsdk.
.kSBBBBbbbbnsdk.
.ksBBBbbbbbnsdk.
..ksBbbbbbnsdk..
..kssbbbbnnsdk..
...ksbbbnnsdk...
....kssnnsddk...
.....kssddkk....
......kkkk......
................''')

# Ward (Magic Resist): a violet orb on a gold stand.
icon('ward', '''
................
.....kkkkk......
...kkVUUuukk....
..kVVUUuuuuvk...
..kVIUuuuuuvk...
.kUUUuuuuuuvvk..
.kUuuuuuuuuvvk..
.kuuuuuuuuvvvk..
.kuuuuuuuvvvvk..
..kuuuuuvvvvk...
..kvuuvvvvvvk...
...kkvvvvvkk....
....kGGgggok....
...kGggggoook...
...kkkkkkkkkk...
................''')

# Attack Speed: a gold lightning bolt.
icon('spd', '''
........kkkkk...
.......kYGGgk...
......kYGgok....
.....kYGgok.....
....kYGgok......
...kYGggkkkkk...
..kYGggggggok...
..kkkkkGggok....
......kGgok.....
.....kGgok......
....kGgok.......
...kGgok........
..kGok..........
..kok...........
..kk............
................''')

# Gold: a coin with a raised rim.
icon('gold', '''
................
.....kkkkkk.....
...kkYYGGGgkk...
..kYYGGGGGgggk..
.kYGGooooooggok.
.kYGoGGGGggogok.
kYGoGGggggggogok
kGGoGgggggggogok
kGgoGgggggggogok
kGgoggggggggogok
kggoggggggggoook
.kgooggggggoook.
.kogoooooooooook
..kooooooooook..
...kkoooooookk..
.....kkkkkkk....''')

# Upkeep: a gold balance scale.
icon('upkeep', '''
.......kk.......
......kYGk......
.kkkkkkGgkkkkkk.
kYGGGGGGgggggook
.kkk..kGgk..kkk.
.kGk..kGgk..kGk.
kGgok.kGgk.kGgok
kGgok.kGgk.kGgok
kkkkkkkGgkkkkkkk
YGGgokkGgkkGGgok
kooook.kGk.koook
.kkkk..kGk..kkkk
......kGgok.....
....kkGGggokk...
...kYGGgggooook.
...kkkkkkkkkkkk.''')

# Focus: a four-point sparkle.
icon('focus', '''
.......kk.......
.......kIk......
......kIik......
......kIik......
.....kIiigk.....
..kkkIIiiggkkk..
kkIIIIIiiggggokk
.kIIiiiiigggook.
..kkkiiigggkkk..
.....kiggok.....
......kgok......
......kgok......
.......kok......
.......kk.......
................
................''')

# Population: two heads and shoulders.
icon('pop', '''
................
...kkk..........
..kAAak...kkk...
..kAaack.kAAak..
..kaacck.kAaack.
...kcck..kaacck.
..kkkkkk..kcck..
.kBBBbbnk.kkkkk.
kBBbbbbbnkEEeefk
kBbbbbbbnkEeeeff
kbbbbbbnnkeeeeff
kbbbbbnnnkeeefff
kkkkkkkkkkkkkkkk
................
................
................''')

# Total Combat Strength: a raised fist.
icon('tcs', '''
................
...kkkkkkkk.....
..kAAkAAkAAk....
.kAAakAakAakk...
.kAaakaakaakAk..
.kaackacckackak.
.kkkkkkkkkkkcak.
.kAAAAAaaaaakck.
.kAaaaaaaaacck..
..kaaaaaaacck...
...kaaacccck....
...kkkkkkkkk....
...kRrrrrrmk....
...kRrrrrrmk....
...kkkkkkkkk....
................''')

# Deck: a stack of card backs.
icon('deck', '''
................
...kkkkkkkkkk...
...kGggggggok...
..kkkkkkkkkkok..
..kEEEEEEEeekk..
..kEkkkkkkkfek..
..kEkGgggokfek..
..kEkgYGgokfek..
..kEkgGgookfek..
..kEkgggookfek..
..kEkooooookfek.
..kEkkkkkkkkfek.
..kEeeeeeeefffk.
..kkkkkkkkkkkkk.
................
................''')

# Crown (Leader).
icon('crown', '''
................
................
..k....kk....k..
.kYk..kYGk..kYk.
.kGk..kGgk..kGk.
.kGgk.kGgk.kGok.
.kGggkGgggkgGok.
.kGgggGgggggook.
.kGgRgggBggRgok.
.kGgmggonggmook.
.kYGGGGggggggok.
.kooooooooooook.
.kkkkkkkkkkkkkk.
................
................
................''')

# Star (Hero).
icon('star', '''
................
.......kk.......
......kYGk......
......kYgk......
.....kYGgok.....
kkkkkkYGggkkkkkk
kYYYGGGGgggggook
.kGGGGggggggook.
..kkGggggggokk..
...kGgggggggk...
...kGggokgggk...
..kGgok..kgook..
..kgok....kook..
..kkk......kkk..
................
................''')

# Retainer: a small steel shield with a gold boss.
icon('retainer', '''
................
................
...kkkkkkkkkk...
...kWSSSSSSdk...
...kSSSkkSsdk...
...kSSkGgksdk...
...kSskgokddk...
...kSsskkdddk...
....ksssdddk....
....kssdddk.....
.....ksddk......
......kkk.......
................
................
................
................''')

# Income: a rising arrow over coins.
icon('income', '''
................
.........kkkkkk.
..........kLLek.
.........kLLeek.
........kLEefek.
...kk..kLEefkfk.
..kLEk.kEefk.k..
.kLEeEkEefk.....
kLEefeEefk......
.kEfk.kefk......
..kk...kk.......
...kkkkk..kkkkk.
..kYGGgok.kYGgk.
..kGgggok.kgook.
..kooooook.kkk..
...kkkkkk.......''')

# Army Stacks: a banner on a pole.
icon('stacks', '''
.kk.............
kYGk............
kGok............
.ktkkkkkkkkkk...
.ktkBBBBBbbbnk..
.ktkBCCBBbbnnk..
.ktkBBGGgbbnk...
.ktkBBGgobnk....
.ktkBbbobbnnk...
.ktkbbbbbnnnnk..
.ktkkkkkkkkkkk..
.ktk............
.ktk............
.kwk............
.kwk............
.kkk............''')

# Boons: a medal on a ribbon.
icon('boons', '''
................
...kkkk..kkkk...
...kRRrkkrrmk...
....kRrkkrmk....
....kRrrrrmk....
.....kRrrmk.....
.....kkkkkk.....
....kYGGGgok....
...kYGggggook...
...kGgYGgggok...
...kGgGgoggok...
...kGgggoggok...
...kogggggook...
....kooooook....
.....kkkkkk.....
................''')

# Roguelike effect (weather): a sun behind a cloud.
icon('effect', '''
................
..........k.....
.....k...kHk.k..
....kHk.kHhkkHk.
.....kkkHhhhkk..
........kHhhjk..
....kkkkkkhjjjkk
...kXXXxxkkjjk..
..kXXXXxxxxkkk..
.kXXXxxxxxxxxk..
kXXxxxxxxxxxppk.
kXxxxxxxxxxppqk.
kxxxxxxxxxppqqk.
.kppppppppqqqk..
..kkkkkkkkkkk...
................''')


# Market timer: an hourglass.
icon('timer', '''
................
..kkkkkkkkkkkk..
..kTTttttttwwk..
...kkkkkkkkkk...
...kXxxxxxxpk...
....kXxxxxpk....
.....kGggok.....
......kGok......
......kxpk......
.....kxggpk.....
....kxGgggok....
...kXGGggggok...
...kkkkkkkkkk...
..kTTttttttwwk..
..kkkkkkkkkkkk..
................''')

# Highlights (log and damage meter): a bar chart on parchment.
icon('chart', '''
................
.kkkkkkkkkkkkkk.
.kXXXXXxxxxxxpk.
.kXxxxxxxxkkxpk.
.kXxxxxxxxkPkpk.
.kXxxxxkkxkRkpk.
.kXxxxxkGkkrkpk.
.kXxkkxkgkkrkpk.
.kXxkEkkgkkrkpk.
.kXxkekkgkkrkpk.
.kXxkekkokkmkpk.
.kxxkkkkkkkkkpk.
.kxppppppppppqk.
.kkkkkkkkkkkkkk.
................
................''')

# Caravan round: a cart wheel.
icon('caravan', '''
................
.....kkkkkk.....
...kkTTttttkk...
..kTtkkTkkkwtk..
..kTk.kTk..kwk..
.kTk..kTk...kwk.
.kTkkkkTkkkkkwk.
.kTTTTTGgtttttk.
.kTkkkkTkkkkkwk.
.kTk..kTk...kwk.
..kTk.kTk..kwk..
..kTtkkTkkkwtk..
...kkTttttwkk...
.....kkkkkk.....
................
................''')

# Excursion: a folded map with a red mark.
icon('map', '''
................
................
.kkkkkkkkkkkkkk.
.kXXXkxxxkxxxpk.
.kXxxkxxxkxxppk.
.kXxekxRmkxpppk.
.kXeekxmkkpppqk.
.kXxekkxxkpeeqk.
.kXxxkxxxkpeeqk.
.kxxxkxxxkpppqk.
.kxppkpppkpqqqk.
.kkkkkkkkkkkkkk.
................
................
................
................''')

# Player fight: two crossed swords.
icon('fight', '''
................
.kk..........kk.
kWSk........kSdk
.kSdk......kSdk.
..kSdk....kSdk..
...kSdk..kSdk...
....kSdkkSdk....
.....kSSddk.....
.....kdSdSk.....
....kSdkkdSk....
..kkSdk..kdSkk..
.kGgok....kGgok.
..kok......kok..
.kTk........kwk.
kGok........kGok
.kk..........kk.''')

# Scry: an eye.
icon('scry', '''
................
................
................
.....kkkkkk.....
...kkXXXXxxkk...
..kXXxkkkkxppk..
.kXXxkBBbnkppqk.
kXXxkBCkbnnkpqqk
kXxxkBkkknnkpqqk
.kxxkbbnnnnkqqk.
..kxpkkkkkkqqk..
...kkppppqqkk...
.....kkkkkk.....
................
................
................''')

# Fort (the Trading Post tile): a merchant's stall, a red and white striped awning on two posts over a wooden counter with a stack of
# gold coins. Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a stone tower with a green flag, the retired Fort.
# The id stays 'fort' (code keeps old ids, pl.fort).
icon('fort', '''
................
.kkkkkkkkkkkkkk.
kRRXXRRXXRRXXRRk
kRRXXRRXXRRXXRRk
kmmqqmmqqmmqqmmk
.kmkkqkkmkkqkkm.
.ktk........ktk.
.ktk..kkkk..ktk.
.ktk.kYGgok.ktk.
.ktk.kkkkkk.ktk.
.ktk.kYGgok.ktk.
kkkkkkkkkkkkkkkk
kTTTTTTTTTTTTTtk
ktttttttttttttwk
kkkkkkkkkkkkkkkk
................''')

# Death: a skull.
icon('skull', '''
................
....kkkkkkk.....
...kXXXxxxpk....
..kXXxxxxxppk...
..kXxxxxxxxpqk..
..kxkkkxkkkpqk..
..kxkkkxkkkpqk..
..kxxkxxxkxpqk..
...kxxxkxxppk...
....kxkkkpqk....
....kxpxpxqk....
....kkkkkkkk....
................
................
................
................''')

# Range (batch 3, from Jacob's v0.69 patch notes, Dec 6 2026: "create an icon for attack range"): an arrow into a target.
icon('range', '''
................
.........kkkkk..
........kRRRRRk.
.......kRXXXXXRk
.......kRXPPPXRk
.......kRXPrPXRk
.......kRXWPPXRk
.......kRTXXXXRk
.......kTRRRRRk.
......kT.kkkkk..
.....kT.........
....kT..........
...kT...........
..kT............
.RTk............
rRk.............''')

# Cost-slot marks (from Jacob, Dec 7 2026: "Create a special icon for Retainers that goes in place of the Gold cost spot ... this will
# become our recognizable Retainer icon. Do the same for Tokens."). They replace the grey coin with a dash on cards with no Gold cost.
# DRAFTS for Sarah (SPG), who leads art direction and draws the final UI icons. Shown at 32 px on cards, 16 px on hand cards.
# Retainer: a steel heater shield with a gold crown (sworn to the Leader).
icon('retainer-mark', '''
.kkkkkkkkkkkkkk.
kWWWWWWWSSSSSSdk
kWSSSSSSSSSSssdk
kWSkSSSkkSSSkSdk
kWkYkSkYGkSkGksk
kWkYGkYGGokYGosk
kWkYGGGGGGGGoosk
kWSkGGGYGGGGokdk
kWSkgggggggggkdk
.kSSkkkkkkkkksdk
.kWSSSSSSSsssddk
..kSSSSSssssddk.
..kkSSSsssdddkk.
...kkSsssdddkk..
.....kksddkk....
.......kkk......''')

# Token: a blue hex chit (a battlefield hex) with a parchment pip.
icon('token-mark', '''
.......kk.......
.....kkCCkk.....
...kkCCCCBBkk...
.kkCCCCCBBBBBkk.
.kCCCCCnnBBBBBk.
.kCCCnnbbnCBBBk.
.kCCnbbXXbbCBBk.
.kCCnbXXXxbCBbk.
.kCBnbXXxxbCbbk.
.kBBnbbxxbbCbbk.
.kBBBCCbbCCbbbk.
.kBBBBBCCbbbbbk.
.kkBBBBBbbbbbkk.
...kkBBbbbbkk...
.....kkbbkk.....
.......kk.......''')

# ---------------- Battle looks (batch 7, Dec 7 2026) ----------------
# Blazing (plan Q10 A: the top damage dealer on each side) and Enrage (v0.70/v0.73 keyword) were CSS glows, a first pass
# for Sarah. These are pixel sprites in the house palette instead, two frames each so the CSS can flip them in steps
# (no smooth tweening, like the art). Drawn from code below so the flicker frames stay consistent; Sarah may redraw them.
import math
def _flame(height, width, phase):
    """A flame in 16x16: round at the base, a pointed tip that sways with phase, a gold-white core, orange body,
    a deep red rim and the warm-black outline."""
    g = [['.'] * 16 for _ in range(16)]
    base = 14; inside = set(); mids = {}
    for y in range(base, base - height, -1):
        t = (base - y) / max(1, height - 1)
        f = math.sqrt(max(0, 1 - ((t - 0.28) / 0.3) ** 2)) if t < 0.28 else ((1 - t) / 0.72) ** 1.25
        hw = width / 2 * f
        cx = 7.5 + math.sin(t * 3.0 + phase) * 1.8 * t * t
        mids[y] = (cx, max(hw, 0.5))
        for x in range(16):
            if abs(x - cx) <= max(hw, 0.5): inside.add((x, y))
    # a side tongue licking up off the body, on the other side each frame
    side = -1 if phase < 1 else 1
    ty = base - int(height * 0.38); cx, hw = mids[ty]
    x0 = int(round(cx + side * (hw + 0.5)))
    for k in range(3): inside.add((x0 + side * (k // 2), ty - 1 - k))
    for (x, y) in inside:
        t = (base - y) / max(1, height - 1)
        nb = sum((x + dx, y + dy) in inside for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        cx, hw = mids.get(y, (7.5, 1)); r = abs(x - cx) / max(1, hw)
        if nb < 4: c = 'F'
        elif r < 0.45 and 0.1 < t < 0.55: c = 'H'
        elif r < 0.75 and t < 0.75: c = 'h'
        else: c = 'j'
        g[y][x] = c
    for (x, y) in list(inside):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            X, Y = x + dx, y + dy
            if 0 <= X < 16 and 0 <= Y < 16 and (X, Y) not in inside: g[Y][X] = 'k'
    return '\n' + '\n'.join(''.join(r) for r in g)

def _rage(o):
    """The anger mark: four red strokes bent round the middle, corners turned in; o = 1 pushes them out a pixel (pulse)."""
    g = [['.'] * 16 for _ in range(16)]
    pts = set()
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = (7 if sx < 0 else 8) + sx * (1 + o), (7 if sy < 0 else 8) + sy * (1 + o)
            pts.add((cx, cy))
            for k in range(1, 5): pts.add((cx + sx * k, cy + (sy if k == 4 else 0))); pts.add((cx + (sx if k == 4 else 0), cy + sy * k))  # the ends bend back in: a curve
    for (x, y) in pts: g[y][x] = 'R'
    for (x, y) in pts:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            X, Y = x + dx, y + dy
            if 0 <= X < 16 and 0 <= Y < 16 and (X, Y) not in pts: g[Y][X] = 'k'
    for (x, y) in pts:
        if (x, y - 1) not in pts and (x - 1, y) not in pts: g[y][x] = 'P'
        elif (x + 1, y) not in pts and (x, y + 1) not in pts: g[y][x] = 'r'
    return '\n' + '\n'.join(''.join(r) for r in g)

icon('blaze-a', _flame(10, 9, 0.0))
icon('blaze-b', _flame(11, 9, 1.6))
icon('blazebig-a', _flame(14, 12, 0.0))
icon('blazebig-b', _flame(15, 12, 1.6))
icon('rage-a', _rage(0))
icon('rage-b', _rage(1))

# v0.114 the Arcana marks (doc question 21, Jacob Dec 10 2026: house 16x16 glyphs, not emoji): one small mark per Arcana of the Tarot Deck,
# for the board badge on a used Tarot Deck and the flip toast. Built from simple shapes, lit from the top left, outlined in warm black.
def _arcana(paint):
    g = [['.'] * 16 for _ in range(16)]
    def put(x, y, ch):
        if 0 <= x < 16 and 0 <= y < 16: g[y][x] = ch
    def disc(cx, cy, r, hi, mid, lo, hole=None):
        for y in range(16):
            for x in range(16):
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                if d <= r and not (hole and ((x - hole[0]) ** 2 + (y - hole[1]) ** 2) ** 0.5 <= hole[2]):
                    s = (x - cx) + (y - cy)
                    put(x, y, hi if s < -r * 0.5 else lo if s > r * 0.6 else mid)
    def box(x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): put(x, y, ch)
    paint(put, disc, box)
    inside = {(x, y) for y in range(16) for x in range(16) if g[y][x] not in '.k'}
    for (x, y) in list(inside):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            X, Y = x + dx, y + dy
            if 0 <= X < 16 and 0 <= Y < 16 and (X, Y) not in inside and g[Y][X] == '.': g[Y][X] = 'k'
    return '\n' + '\n'.join(''.join(r) for r in g)

def _sun(put, disc, box):
    for (x, y) in ((7, 1), (8, 1), (7, 14), (8, 14), (1, 7), (1, 8), (14, 7), (14, 8), (3, 3), (12, 3), (3, 12), (12, 12)): put(x, y, 'G')
    disc(7.5, 7.5, 4.2, 'Y', 'G', 'g')
def _wheel(put, disc, box):
    disc(7.5, 7.5, 6.6, 'G', 'g', 'o', hole=(7.5, 7.5, 4.6))
    for k in range(3, 13): put(k, 7, 'o'); put(7, k, 'o')
    disc(7.5, 7.5, 1.6, 'Y', 'G', 'g')
def _star(put, disc, box):
    for k in range(1, 15): put(7, k, 'i'); put(8, k, 'I' if k < 8 else 'i'); put(k, 7, 'I' if k < 8 else 'i'); put(k, 8, 'i')
    for k in range(4, 12): put(k, k, 'i'); put(15 - k, k, 'i')
    box(6, 6, 9, 9, 'I')
def _strength(put, disc, box):
    disc(7.5, 8, 6.8, 'h', 'j', 'F')
    disc(5, 3, 1.3, 'G', 'G', 'g'); disc(10, 3, 1.3, 'G', 'G', 'g')
    disc(7.5, 8.5, 3.8, 'Y', 'G', 'g')
    put(6, 7, 'k'); put(9, 7, 'k'); put(7, 10, 'm'); put(8, 10, 'm')
def _chariot(put, disc, box):
    box(2, 1, 2, 9, 'w'); box(3, 1, 6, 2, 'B'); box(3, 3, 5, 3, 'b')
    box(1, 5, 13, 9, 'r'); box(1, 5, 13, 5, 'R'); box(1, 9, 13, 9, 'm'); box(2, 6, 12, 6, 'G')
    disc(6.5, 11.5, 3.4, 'G', 'g', 'o', hole=(6.5, 11.5, 1.2))
    box(14, 8, 14, 8, 'w')
def _moon(put, disc, box):
    disc(7.5, 7.5, 6.5, 'X', 'x', 'p', hole=(10.5, 5, 5.6))
def _temperance(put, disc, box):
    box(1, 2, 5, 3, 'G'); box(2, 4, 4, 4, 'g'); box(3, 5, 3, 5, 'g')
    box(9, 9, 13, 10, 'G'); box(10, 11, 12, 11, 'g'); box(11, 12, 11, 12, 'g'); box(10, 13, 12, 13, 'g')
    for (x, y) in ((6, 2), (7, 2), (8, 3), (9, 4), (10, 5), (10, 6), (11, 7), (11, 8)): put(x, y, 'B')
def _death(put, disc, box):
    disc(7.5, 6.5, 5.6, 'X', 'x', 'p')
    box(5, 10, 10, 13, 'x'); box(5, 13, 10, 13, 'p')
    box(4, 5, 6, 7, 'Z'); box(9, 5, 11, 7, 'Z'); put(4, 5, 'N'); put(9, 5, 'N')
    put(7, 9, 'k'); put(8, 9, 'k'); put(6, 12, 'k'); put(8, 12, 'k')
def _tower(put, disc, box):
    box(5, 5, 10, 15, 'l'); box(5, 5, 6, 15, 'D'); box(5, 3, 5, 4, 'D'); box(7, 3, 7, 4, 'l'); box(9, 3, 10, 4, 'l')
    put(8, 8, 'h'); put(7, 12, 'h')
    for (x, y) in ((1, 0), (2, 1), (3, 2), (2, 3), (3, 4), (4, 5)): put(x, y, 'I')

for _n, _f in (('sun', _sun), ('wheel', _wheel), ('star', _star), ('strength', _strength), ('chariot', _chariot),
               ('moon', _moon), ('temperance', _temperance), ('death', _death), ('tower', _tower)):
    icon('arcana-' + _n, _arcana(_f))

# The Fool's mark is drawn by hand: a fool's cap, two red points and a gold one, each tipped with a bell, on a gold band.
icon('arcana-fool', '''
................
.kk....kk....kk.
kYGk..kYGk..kYGk
kGgk..kGgk..kGgk
.kRk..kGgk..kRk.
.kRrk.kGgk.kRrk.
..kRrkkGgkkRrk..
..kRrrkGgkRrrk..
...kRrkGgkRrk...
...kRrrGgRrrk...
..kkkkkkkkkkkk..
.kGGGGGGGGGGGGk.
.kgogoggogogogk.
.kooooooooooook.
..kkkkkkkkkkkk..
................''')

# The campaign's chapter marks: stops on a road, one row of 9 to 12 under the campaign's name on the near-black card (#110c0e).
# All three stand on the same flat road stone, so the row keeps one base line and one width; what stands on it tells the state by
# shape and value, not by colour alone. The outline vanishes on that card, so each part is edged in its own mid tone.
# Won: a gold swallow-tailed flag planted on the stone.
icon('chapter-won', '''
...kk...........
..kGGkkkkk......
..kTkGGGGGkkkkk.
..ktkgggggGGGGGk
..ktkgggggggggk.
..ktkgggggggok..
..ktkggggggok...
..ktkgggggggok..
..ktkoooogggggk.
..ktkkkkkoooook.
..ktk...kkkkkk..
.kktkkkkkkkkkk..
kDDDDllllllyyyk.
kllllllllyyyyyk.
.kyyyyyyyyyyyk..
..kkkkkkkkkkk...''')

# The one to play next: the beacon is lit, white-hot in the middle, the brightest thing in the row.
icon('chapter-next', '''
.........kk.....
........khk.....
.......khhk.....
..kk..khHhkk....
..khkkhHHhkhk...
..khhkhHHhhhkk..
.kjhHhHXHHhHhjk.
.kjhHHXXXHHHhjk.
.kjhHXXXXXHHhjk.
..kjhHXXXXHhjk..
...kjhhHHhhjk...
.kkkkjjjjjjkkk..
kDDDDllllllyyyk.
kllllllllyyyyyk.
.kyyyyyyyyyyyk..
..kkkkkkkkkkk...''')

# Still ahead: a bare grey signpost that points on down the road.
icon('chapter-ahead', '''
................
......kkkk......
......kDyk......
.kkkkkklykkkk...
.kDDDDDllllykk..
.kllllllllllyyk.
.klllllllllllyyk
.klllllllllyyyk.
.kyyyyyyyyyykk..
.kkkkkklykkkk...
......klyk......
.kkkkkklykkkkk..
kDDDDllllllyyyk.
kllllllllyyyyyk.
.kyyyyyyyyyyyk..
..kkkkkkkkkkk...''')

# The six small controls that were typed characters or a smooth drawing until Dec 29 2026 (Jacob: icons for "anything that needs it").
# Same light and shadow as Sarah's 41: lit top left, one shadow side, gold for what you press, red for what closes or silences.
# PLACEHOLDERS until she draws hers. Menu: three gold bars.
icon('menu', '''
................
.kkkkkkkkkkkkkk.
.kYYGGGGGGGGgok.
.kGgggggggggook.
.kkkkkkkkkkkkkk.
................
.kkkkkkkkkkkkkk.
.kYYGGGGGGGGgok.
.kGgggggggggook.
.kkkkkkkkkkkkkk.
................
.kkkkkkkkkkkkkk.
.kYYGGGGGGGGgok.
.kGgggggggggook.
.kkkkkkkkkkkkkk.
................''')

# Pause: two gold bars.
icon('pause', '''
................
..kkkkk..kkkkk..
..kYYgk..kYYgk..
..kYGgk..kYGgk..
..kGGgk..kGGgk..
..kGGgk..kGGgk..
..kGGgk..kGGgk..
..kGGgk..kGGgk..
..kGGgk..kGGgk..
..kGGgk..kGGgk..
..kGGgk..kGGgk..
..kGGok..kGGok..
..kGgok..kGgok..
..kgook..kgook..
..kkkkk..kkkkk..
................''')

# Play (go on after a pause): a gold triangle.
icon('play', '''
................
...kk...........
...kYkk.........
...kYYYkk.......
...kYGGGYkk.....
...kGGGGGGYkk...
...kGGGGGGGGYkk.
...kGGGGGGGGGgk.
...kGGGGGGGGgok.
...kGGGGGGgokk..
...kGGGGgokk....
...kGGgokk......
...kgokk........
...kkk..........
................
................''')

# Close: a red cross.
icon('close', '''
................
..kkk......kkk..
.kPRrk....kPRrk.
.kRRrrk..kPRrmk.
.krrrrrkkPRrmk..
..krrrrrRRrmk...
...krrrrrrmk....
....krrrrmk.....
....kRrrrrk.....
...kPRrrrrrk....
..kPRrmmrrrrk...
.kPRrmkkmrrrrk..
.kRrmk..kmrrmk..
.krmk....kmmmk..
..kkk.....kkk...
................''')

# Sound on: a gold speaker sending out two rings.
icon('sound', '''
................
......kk....kk..
.....kYk....kik.
....kYGk.kk..kik
.kkkYGGk.kik.kik
.kYYGGGk..kik.ki
.kYGGGGk..kik.ki
.kGGGGgk..kik.ki
.kGGGGgk..kik.ki
.kGGGggk..kik.ki
.kggGggk..kik.ki
.kkkgggk.kik.kik
....kgok.kk..kik
.....kok....kik.
......kk....kk..
................''')

# Sound off: the same speaker gone grey, a red cross where its rings were.
icon('sound-off', '''
................
......kk........
.....kWk........
....kWSk........
.kkkWSSk........
.kWWSSSkkk...kkk
.kWSSSSkPRk.kPRk
.kSSSSskrRRkRRmk
.kSSSSsk.kRrrmk.
.kSSSssk.kRrrmk.
.kssSsskrRrkrRmk
.kkkssskRrk.krmk
....ksdkkk...kkk
.....kdk........
......kk........
................''')

def rgba(rows):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.': im.putpixel((x, y), tuple(K[ch]) + (255,))
    return im

if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
    args = sys.argv[1:]; sheet_to = None; sheet_only = '--sheet-only' in args
    for flag in ('--sheet', '--sheet-only'):
        if flag in args: sheet_to = os.path.abspath(args[args.index(flag) + 1])
    pal = palette()
    out, uris = os.path.join(root, 'art', 'ui'), {}
    os.makedirs(out, exist_ok=True)
    names = list(ICONS)
    S, G, cols = 8, 8, 7
    rows_n = (len(names) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * (16 * S + G) + G, rows_n * (16 * S + G) + G), (43, 26, 14, 255))
    import hand  # Sarah's hand-finished pictures (tools/art-src/hand/ui/<name>.png) win over the drawing below for their name
    check_only, stale = '--check' in args, []
    for k, n in enumerate(names):
        im = hand.load('ui', n) or rgba(ICONS[n])
        assert all(px[:3] in pal for px in list(im.getdata()) if px[3]), n
        if check_only:
            f = os.path.join(out, n + '.png')
            if not os.path.exists(f) or Image.open(f).convert('RGBA').tobytes() != im.tobytes(): stale.append(n)
            continue
        if not sheet_only: im.save(os.path.join(out, n + '.png'), optimize=True)
        b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
        uris[n] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
        sheet.alpha_composite(im.resize((16 * S, 16 * S), Image.NEAREST), (G + (k % cols) * (16 * S + G), G + (k // cols) * (16 * S + G)))
    if check_only:
        for n in stale: print('FAIL art/ui/%s.png does not match ui_icons.py (or its hand-finished picture)' % n)
        print('%d UI icons checked%s' % (len(names), ', art/ui matches ui_icons.py' if not stale else ''))
        sys.exit(1 if stale else 0)
    if sheet_to:  # same pixels as the file already there: leave it, so a different Pillow never makes a change git would see
        old = Image.open(sheet_to).convert('RGBA') if os.path.exists(sheet_to) else None
        same = old is not None and old.size == sheet.size and old.tobytes() == sheet.tobytes()
        if not same: sheet.save(sheet_to)
        print(('unchanged: ' if same else 'wrote ') + sheet_to)
    if sheet_only: sys.exit(0)
    with open(os.path.join(root, 'src', 'v21', 'ui-icons.js'), 'w') as f:
        f.write('// Generated by tools/art-src/ui_icons.py (16x16 UI icons, from Jacob, Dec 2 2026). Do not edit by hand.\n')
        f.write('(function (M) { M.UI_ICONS = ' + json.dumps(uris, indent=0) + '; })(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')
    print('wrote', len(names), 'UI icons')
