"""Hand-finished art: Sarah's own pixels win over the code drawing for their id.

Sarah (SPG) leads art direction. Since Dec 18 2026 a picture she finishes by hand in Aseprite replaces the code drawing for
that one id; every id she has not touched stays code-drawn. Her PNGs live in tools/art-src/hand/<lane>/<id>.png, and the
lane's script (ui_icons.py for 'ui', ui_frames.py for the 'menu' rows) uses one whenever it is there, so the game files, the data URIs and the checks all
follow it.

The round trip for a lane:
  python3 tools/art-src/hand.py sheet ui OUT.png    an edit sheet of the lane at 1x on a fixed grid (and OUT.txt, its order)
  python3 tools/art-src/hand.py slice ui SHEET.png  cut her edited sheet back up; each cell that differs from the code
                                                    drawing becomes tools/art-src/hand/ui/<id>.png, a cell that matches the
                                                    code again drops its hand file. Then run the lane's script.
  python3 tools/art-src/hand.py check               every hand file: a known id, the lane's size, palette colours only,
                                                    each pixel fully clear or fully solid (CI runs this)

Sheet rules (tell the artist): keep the canvas size and the grid, one sprite a cell in the order of the .txt, no gaps,
colours from tools/art-src/merchant-palette.hex only, no soft edges (alpha 0 or 255).
"""
import os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pixelkit import palette

# lane: cell size, sheet columns, the order file of the sheet the artist holds
LANES = {'ui': {'size': 16, 'cols': 8, 'order': os.path.join(HERE, 'hand', 'ui-sheet.txt')},
         'menu': {'size': 24, 'cols': 3, 'order': os.path.join(HERE, 'hand', 'menu-sheet.txt')}}  # main menu rows, nine-slice, 8 px corners

def lane_ids(lane):
    if lane == 'ui':
        import ui_icons
        return list(ui_icons.ICONS)
    if lane == 'menu':
        import ui_frames
        return list(ui_frames.MENU)
    raise SystemExit('unknown lane ' + lane)

def code_drawing(lane, i):
    if lane == 'ui':
        import ui_icons
        return ui_icons.rgba(ui_icons.ICONS[i])
    if lane == 'menu':
        import ui_frames
        return ui_frames.to_image(ui_frames.PIECES[i][0])
    raise SystemExit('unknown lane ' + lane)

def path(lane, i): return os.path.join(HERE, 'hand', lane, i + '.png')

def problems(im, size):
    """What is wrong with a hand-finished picture: size, soft edges, colours outside the palette."""
    out = []
    if im.size != (size, size): out.append('is %dx%d, not %dx%d' % (im.size + (size, size)))
    a = np.array(im.convert('RGBA'))
    soft = ((a[..., 3] > 0) & (a[..., 3] < 255)).sum()
    if soft: out.append('%d half-clear pixel(s); use fully clear or fully solid' % soft)
    pal = palette(); solid = a[a[..., 3] == 255][:, :3]
    off = sorted({tuple(int(v) for v in c) for c in solid} - pal)
    if off: out.append('colours not in the palette: ' + ', '.join('#%02x%02x%02x' % c for c in off[:8]) + (' ...' if len(off) > 8 else ''))
    return out

def load(lane, i):
    """The hand-finished picture for this id, or None. Fails loudly on a picture that breaks the lane's rules."""
    p = path(lane, i)
    if not os.path.exists(p): return None
    im = Image.open(p).convert('RGBA'); bad = problems(im, LANES[lane]['size'])
    if bad: raise SystemExit('%s: %s' % (os.path.relpath(p), '; '.join(bad)))
    return im

def order(lane):
    return [l.split()[-1] for l in open(LANES[lane]['order']) if l.strip() and l.split()[0].isdigit()]

def sheet(lane, out):
    L = LANES[lane]; ids = order(lane); s, cols = L['size'], L['cols']
    missing = sorted(set(lane_ids(lane)) - set(ids))
    if missing: ids += missing  # a new id goes at the end, so cells the artist already has keep their place
    rows = (len(ids) + cols - 1) // cols
    sh = Image.new('RGBA', (cols * s, rows * s), (0, 0, 0, 0))
    for n, i in enumerate(ids):
        im = load(lane, i) or code_drawing(lane, i)
        sh.paste(im, ((n % cols) * s, (n // cols) * s))
    sh.save(out)
    txt = os.path.splitext(out)[0] + '.txt'
    with open(txt, 'w') as f:
        f.write('%s edit sheet: %d columns, %dx%d cells, no gaps, left to right then top to bottom.\n' % (lane, cols, s, s))
        f.write(''.join('%d %s\n' % (n + 1, i) for n, i in enumerate(ids)))
    print('wrote', out, sh.size, 'and', txt)

def slice_sheet(lane, src):
    L = LANES[lane]; ids = order(lane); s, cols = L['size'], L['cols']
    sh = Image.open(src).convert('RGBA'); rows = (len(ids) + cols - 1) // cols
    if sh.size != (cols * s, rows * s): raise SystemExit('%s is %dx%d; the %s sheet is %dx%d' % ((src,) + sh.size + (lane, cols * s, rows * s)))
    known = set(lane_ids(lane)); os.makedirs(os.path.join(HERE, 'hand', lane), exist_ok=True)
    changed, back, bad = [], [], []
    for n, i in enumerate(ids):
        if i not in known: continue
        cell = sh.crop(((n % cols) * s, (n // cols) * s, (n % cols + 1) * s, (n // cols + 1) * s))
        a = np.array(cell); a[a[..., 3] == 0] = 0; cell = Image.fromarray(a)
        why = problems(cell, s)
        if why: bad.append('%d %s: %s' % (n + 1, i, '; '.join(why))); continue
        code = np.array(code_drawing(lane, i)); code[code[..., 3] == 0] = 0
        if np.array_equal(a, code):
            if os.path.exists(path(lane, i)): os.remove(path(lane, i)); back.append(i)
            continue
        prev = load(lane, i)
        if prev is None or not np.array_equal(np.array(prev), a): changed.append(i)
        cell.save(path(lane, i), optimize=True)
    for b in bad: print('NOT TAKEN', b)
    print('hand-finished now or changed:', ', '.join(changed) or 'none')
    if back: print('back to the code drawing:', ', '.join(back))
    return not bad

def check():
    n, bad = 0, []
    for lane in LANES:
        d = os.path.join(HERE, 'hand', lane)
        if not os.path.isdir(d): continue
        known = set(lane_ids(lane))
        for f in sorted(os.listdir(d)):
            if not f.endswith('.png'): continue
            i = f[:-4]; n += 1
            if i not in known: bad.append('%s/%s: no such id in the %s lane' % (lane, f, lane)); continue
            why = problems(Image.open(os.path.join(d, f)), LANES[lane]['size'])
            if why: bad.append('%s/%s: %s' % (lane, f, '; '.join(why)))
    for b in bad: print('FAIL', b)
    print('%d hand-finished picture(s) checked%s' % (n, ', all good' if not bad else ''))
    return not bad

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['check']: sys.exit(0 if check() else 1)
    if len(a) == 3 and a[0] == 'sheet': sheet(a[1], a[2]); sys.exit(0)
    if len(a) == 3 and a[0] == 'slice': sys.exit(0 if slice_sheet(a[1], a[2]) else 1)
    print(__doc__); sys.exit(2)
