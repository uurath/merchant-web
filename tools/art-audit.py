#!/usr/bin/env python3
"""Art audit: measure every 64x64 icon in art/ against the craft rules in docs/ART-CRAFT.md. Report only, no CI gate:
a full-bleed Biome fails contrast by design, and a one-ramp icon can be right (a plain coin). Read the lists, then look.

  python3 tools/art-audit.py                    summary over art/ and the worst dozen on each measure
  python3 tools/art-audit.py ID ...             every number for these icons
  python3 tools/art-audit.py --csv FILE         also one row per icon
  python3 tools/art-audit.py --dir DIR          measure another folder of 64x64 PNGs instead of art/
  python3 tools/art-audit.py --compare DIR      DIR (before) against art/ (after): means, counts, what got worse
  python3 tools/art-audit.py --read FILE ID ... write a read-test strip: 64 px, 32 px, 16 px, 32 px greyscale, mirrored

Measures (a share is of the subject's pixels; the subject is every pixel not in a BACKS colour):
  cov       subject coverage of the square (big and centred: most kinds sit between 0.45 and 0.9)
  lone      body pixels (subject minus outline) with no same-colour pixel among their 8 neighbours: speckle
  scatter   body pixels with no same-colour pixel among their 4 neighbours: speckle plus checker dither
  ramps     palette ramps the subject uses (the rule: 3 or 4 carry 60/30/10)
  outline   warm-black outline pixels as a share of the subject (the rule: under a fifth)
  contrast  luminance difference (0 to 255) between the subject's mean and the background's mean
  accent    share of subject pixels at saturation over 0.6: the one bright thing (near 0 is a dull icon)
"""
import os, sys, csv, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art-src'))
import pixelkit as K  # noqa: E402

ART = os.path.join(ROOT, 'art')
N = 64
KEY = lambda rgb: int(rgb[0]) * 65536 + int(rgb[1]) * 256 + int(rgb[2])
BACK_KEYS = np.array(sorted({KEY(c) for b in K.BACKS.values() for c in b}))
RAMP_OF = {}
for name, ramp in K.RAMPS.items():
    for c in ramp:
        RAMP_OF.setdefault(KEY(c), name)
OUTLINE = np.array(K.OUTLINE)
# Past these an icon goes on a worst list (the Dec 16 2026 audit's lines; docs/ART-CRAFT.md says why).
LIMITS = {'lone': ('>', 0.02), 'scatter': ('>', 0.08), 'ramps': ('>=', 7), 'outline': ('>', 0.25),
          'contrast': ('<', 25), 'accent': ('<', 0.02)}
COLS = ['cov', 'lone', 'scatter', 'ramps', 'outline', 'contrast', 'accent']


def biome_ids():
    """Ids of the Biome rows (full bleed, so their contrast and coverage fail by design)."""
    f = os.path.join(ROOT, 'data', 'v21', 'biomes.csv')
    if not os.path.exists(f): return set()
    with open(f, newline='', encoding='utf-8') as fh:
        rows = list(csv.DictReader(fh))
    key = next((k for k in (rows[0] if rows else {}) if k.strip().lower() == 'id'), None)
    return {r[key].strip() for r in rows if key and r.get(key)}


def measure(img):
    """The measures for one 64x64 RGB array."""
    h, w, _ = img.shape
    keys = (img[..., 0].astype(np.int64) * 65536 + img[..., 1].astype(np.int64) * 256 + img[..., 2].astype(np.int64))
    isback = np.isin(keys, BACK_KEYS)
    outline = np.all(img == OUTLINE, axis=2)
    subj = ~isback
    body = subj & ~outline
    pad = np.pad(img, ((1, 1), (1, 1), (0, 0)), mode='edge')
    same8 = np.zeros((h, w), bool); same4 = np.zeros((h, w), bool)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy == 0 and dx == 0: continue
            eq = np.all(pad[1 + dy:h + 1 + dy, 1 + dx:w + 1 + dx] == img, axis=2)
            same8 |= eq
            if dy == 0 or dx == 0: same4 |= eq
    ns = max(int(subj.sum()), 1); nb = max(int(body.sum()), 1)
    ramps = sorted({RAMP_OF[k] for k in np.unique(keys[body]) if k in RAMP_OF})
    lum = img[..., 0] * 0.299 + img[..., 1] * 0.587 + img[..., 2] * 0.114
    mx = img.max(axis=2).astype(float); mn = img.min(axis=2).astype(float)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    return {
        'cov': round(float(subj.mean()), 3),
        'lone': round(float((body & ~same8).sum() / nb), 4),
        'scatter': round(float((body & ~same4).sum() / nb), 4),
        'ramps': len(ramps), 'ramplist': ' '.join(ramps),
        'outline': round(float(outline.sum() / ns), 3),
        'contrast': round(float(abs(lum[subj].mean() - lum[isback].mean())) if isback.any() and subj.any() else 0.0, 1),
        'accent': round(float((sat[subj] > 0.6).mean()) if subj.any() else 0.0, 3),
    }


def load(folder, ids=None):
    """{id: measures} for every 64x64 PNG in folder (or only ids)."""
    out = {}
    names = sorted(f[:-4] for f in os.listdir(folder) if f.endswith('.png'))
    if ids: names = [i for i in ids if i in names] + [i for i in ids if i not in names]
    for id_ in names:
        f = os.path.join(folder, id_ + '.png')
        if not os.path.exists(f):
            sys.exit('no such icon: %s' % f)
        im = Image.open(f).convert('RGB')
        if im.size != (N, N): continue
        out[id_] = measure(np.array(im))
    return out


def beyond(col, v):
    op, lim = LIMITS[col]
    return v > lim if op == '>' else v >= lim if op == '>=' else v < lim


def summary(rows, biomes, top=12):
    ids = sorted(rows)
    print('%d icons' % len(ids))
    for col in COLS:
        vals = np.array([rows[i][col] for i in ids], float)
        line = '  %-9s min %-7g median %-7g max %-7g' % (col, round(vals.min(), 3), round(np.median(vals), 3), round(vals.max(), 3))
        if col in LIMITS:
            op, lim = LIMITS[col]
            line += '   %d icons %s %g' % (sum(beyond(col, v) for v in vals), op, lim)
        print(line)
    for col in COLS:
        if col not in LIMITS: continue
        op, lim = LIMITS[col]
        worst = sorted(ids, key=lambda i: rows[i][col], reverse=(op != '<'))[:top]
        worst = [i for i in worst if beyond(col, rows[i][col])]
        if not worst: continue
        print('worst %s (%s %g):' % (col, op, lim))
        for i in worst:
            tag = ' (Biome, full bleed by design)' if i in biomes and col in ('contrast', 'cov') else ''
            extra = ' ' + rows[i]['ramplist'] if col == 'ramps' else ''
            print('  %-28s %g%s%s' % (i, rows[i][col], extra, tag))


def compare(before, after):
    ids = sorted(set(before) & set(after))
    print('%d icons in both (%d only before, %d only after)' % (len(ids), len(set(before) - set(after)), len(set(after) - set(before))))
    for col in COLS:
        b = np.array([before[i][col] for i in ids], float); a = np.array([after[i][col] for i in ids], float)
        line = '  %-9s mean %-8g -> %-8g' % (col, round(b.mean(), 4), round(a.mean(), 4))
        if col in LIMITS:
            op, lim = LIMITS[col]
            line += '   icons %s %g: %d -> %d' % (op, lim, sum(beyond(col, v) for v in b), sum(beyond(col, v) for v in a))
        print(line)
    worse = [(i, before[i]['lone'], after[i]['lone']) for i in ids if after[i]['lone'] > before[i]['lone'] + 0.01]
    if worse:
        print('lone rose by over a point on %d:' % len(worse))
        for i, b, a in sorted(worse, key=lambda t: t[1] - t[2])[:20]: print('  %-28s %g -> %g' % (i, b, a))
    dim = [(i, before[i]['contrast'], after[i]['contrast']) for i in ids if after[i]['contrast'] < before[i]['contrast'] - 5]
    if dim:
        print('contrast fell by over 5 on %d:' % len(dim))
        for i, b, a in sorted(dim, key=lambda t: t[2] - t[1])[:20]: print('  %-28s %g -> %g' % (i, b, a))
    same = sum(1 for i in ids if before[i] == after[i])
    print('%d icons measure the same' % same)


def read_strip(folder, ids, out):
    """A read-test strip: the icon at 2x, box-downscaled to 32 and 16 px (shown at 2x), 32 px greyscale, mirrored."""
    G = 8; ground = (44, 30, 22)
    try: font = ImageFont.truetype('DejaVuSans.ttf', 11)
    except OSError: font = ImageFont.load_default()
    widths = [128, 64, 32, 64, 128]
    W = sum(widths) + G * (len(widths) + 1); RH = 128 + 18 + G
    sheet = Image.new('RGB', (W, RH * len(ids) + G), ground)
    d = ImageDraw.Draw(sheet)
    for r, id_ in enumerate(ids):
        f = os.path.join(folder, id_ + '.png')
        if not os.path.exists(f): sys.exit('no such icon: %s' % f)
        im = Image.open(f).convert('RGB')
        s32 = im.resize((32, 32), Image.BOX); s16 = im.resize((16, 16), Image.BOX)
        panes = [im.resize((128, 128), Image.NEAREST), s32.resize((64, 64), Image.NEAREST), s16.resize((32, 32), Image.NEAREST),
                 s32.convert('L').convert('RGB').resize((64, 64), Image.NEAREST),
                 im.transpose(Image.FLIP_LEFT_RIGHT).resize((128, 128), Image.NEAREST)]
        x = G; y = G + r * RH
        for p in panes:
            sheet.paste(p, (x, y + (128 - p.size[1]) // 2)); x += p.size[0] + G
        d.text((G, y + 128 + 3), '%s   64 px | 32 | 16 | 32 grey | mirrored' % id_, fill=(217, 199, 154), font=font)
    sheet.save(out)
    print('wrote', out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--dir', default=ART)
    ap.add_argument('--csv')
    ap.add_argument('--compare', metavar='DIR')
    ap.add_argument('--read', metavar='FILE')
    ap.add_argument('--top', type=int, default=12)
    a = ap.parse_args()
    if a.read:
        if not a.ids: sys.exit('--read needs ids')
        return read_strip(a.dir, a.ids, a.read)
    rows = load(a.dir, a.ids or None)
    if a.compare:
        return compare(load(a.compare), rows)
    if a.csv:
        with open(a.csv, 'w', newline='') as fh:
            w = csv.DictWriter(fh, fieldnames=['id'] + COLS + ['ramplist'])
            w.writeheader()
            for i in sorted(rows): w.writerow(dict(id=i, **rows[i]))
        print('wrote', a.csv)
    if a.ids:
        for i in a.ids:
            r = rows[i]
            print('%s: ' % i + '  '.join('%s %g' % (c, r[c]) for c in COLS) + '  ramps: ' + r['ramplist'])
        return
    summary(rows, biome_ids(), a.top)


if __name__ == '__main__':
    main()
