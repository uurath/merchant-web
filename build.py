#!/usr/bin/env python3
"""Bundle Merchant into single files for static hosting.
dist/index.html          : the whole game in one file, rules v0.21 (itch.io, play.uurath.com, offline)
dist/v020.html           : the old rules v0.20 build
dist/merchant-artifact.html : same page without the html/head/body skeleton (for a claude.ai Artifact)
Game data is copied from data/*.csv into the page at build time. Edit the CSVs, not the code.
Art: art/<id>.png (exactly 64x64) is embedded; anything missing gets the drawn placeholder."""
import base64, json, pathlib, re, struct
root = pathlib.Path(__file__).parent

def tables_v21():
    # Read the key -> file map straight from src/v21/data.js so the two never drift.
    js = (root / 'src' / 'v21' / 'data.js').read_text()
    return {k: f for k, f in re.findall(r"(\w+): \{ file: '([^']+)'", js)}

# Keys match TABLES in src/data.js (rules v0.20 build)
TABLES_V20 = {'leaders': 'leaders.csv', 'cards': 'cards.csv', 'routes': 'trade-routes.csv', 'castle': 'castle-tiers.csv', 'backlog': 'backlog.csv'}

def art_embed():
    art, skipped = {}, []
    for f in sorted((root / 'art').glob('*.png')):
        b = f.read_bytes()
        w, h = struct.unpack('>II', b[16:24]) if b[:8] == b'\x89PNG\r\n\x1a\n' else (0, 0)
        if (w, h) != (64, 64):
            skipped.append(f'{f.name} ({w}x{h})'); continue
        art[f.stem] = 'data:image/png;base64,' + base64.b64encode(b).decode()
    return '<script type="application/json" id="art-map">' + json.dumps(art) + '</script>\n', art, skipped

def build(page, folder, tables, prefix):
    src = (root / page).read_text()
    out = re.sub(r'<script src="(src/[^"]+)"></script>', inline_script, src)
    out = re.sub(r'<link rel="stylesheet" href="(src/[^"]+)">', inline_css, out)
    embed = ''
    for key, f in tables.items():
        t = (root / folder / f).read_text().replace('</', '<\\/')
        embed += f'<script type="text/csv" id="{prefix}{key}">\n{t}</script>\n'
    a, art, skipped = art_embed()
    return out.replace('<!--CSV-->', embed + a), art, skipped

def inline_script(m):
    js = (root / m.group(1)).read_text().replace('</script', '<\\/script')
    return f'<script>\n{js}\n</script>'
def inline_css(m):
    return '<style>\n' + (root / m.group(1)).read_text() + '\n</style>'

(root / 'dist').mkdir(exist_ok=True)
old, _, _ = build('v020.html', 'data', TABLES_V20, 'csv-')
(root / 'dist' / 'v020.html').write_text(old)
out, art, skipped = build('index.html', 'data/v21', tables_v21(), 'csv21-')
(root / 'dist' / 'index.html').write_text(out)
frag = re.sub(r'<!doctype html>\s*<html[^>]*>\s*<head>\s*', '', out, flags=re.I)
frag = re.sub(r'<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*', '', frag)
frag = re.sub(r'</head>\s*<body>', '', frag).replace('</body>\n</html>', '')
(root / 'dist' / 'merchant-artifact.html').write_text(frag)
print('built dist/index.html', len(out) // 1024, 'KB,', len(art), 'art images' + (', skipped (not 64x64): ' + ', '.join(skipped) if skipped else ''))
