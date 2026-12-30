#!/usr/bin/env python3
"""Bundle Merchant into single files for static hosting.
dist/index.html          : the whole game in one file (itch.io, play.uurath.com, offline); the rules version is V.RULES_VERSION in src/v21/rules.js
dist/merchant-artifact.html : same page without the html/head/body skeleton (for a claude.ai Artifact)
dist/site/               : the game's page as GitHub Pages serves it: index.html, src, data and art, side by side (.github/workflows/publish.yml)
All three carry the code without its comments: they are a third of what a player would download, and the source keeps them. Line numbers stay as in src.
Game data is copied from data/v21/*.csv into the page at build time. Edit the CSVs, not the code.
Art: art/<id>.png (exactly 64x64) is embedded; anything missing gets the drawn placeholder.
Title art: art/title/<name>.png (any size, e.g. Sarah's 256x64 title banner) is embedded as is in #title-art."""
import base64, json, pathlib, re, shutil, struct
root = pathlib.Path(__file__).parent

def tables_v21():
    # Read the key -> file map straight from src/v21/data.js so the two never drift.
    js = (root / 'src' / 'v21' / 'data.js').read_text()
    return {k: f for k, f in re.findall(r"(\w+): \{ file: '([^']+)'", js)}

def art_embed():
    art, skipped = {}, []
    for f in sorted((root / 'art').glob('*.png')):
        b = f.read_bytes()
        w, h = struct.unpack('>II', b[16:24]) if b[:8] == b'\x89PNG\r\n\x1a\n' else (0, 0)
        if (w, h) != (64, 64):
            skipped.append(f'{f.name} ({w}x{h})'); continue
        art[f.stem] = 'data:image/png;base64,' + base64.b64encode(b).decode()
    # Cut-out badges (Dec 7 2026, from Jacob): art/cut/<id>.png, 64x64 on a clear background, keyed 'cut/<id>'.
    for f in sorted((root / 'art' / 'cut').glob('*.png')):
        art['cut/' + f.stem] = 'data:image/png;base64,' + base64.b64encode(f.read_bytes()).decode()
    # Title art (Dec 6 2026, Sarah's title banner): art/title/*.png at any size, bytes copied as drawn.
    title = {f.stem: 'data:image/png;base64,' + base64.b64encode(f.read_bytes()).decode() for f in sorted((root / 'art' / 'title').glob('*.png'))}
    # World map (Dec 11 2026, PR #159): the 1x map rides with the title art for the chapter briefing's map box.
    # The redraw (Dec 12 2026): the briefing reads the label-free luminara-base.png and sets the names as HTML (src/v21/map-labels.js).
    title['map/luminara-base'] = 'data:image/png;base64,' + base64.b64encode((root / 'art' / 'map' / 'luminara-base.png').read_bytes()).decode()
    # Tile scenes (Dec 12 2026, batch 5 of the campaign scenes plan): art/tiles/<id>.png, keyed 'tiles/<id>' (ui21.js tileSrc).
    title.update({'tiles/' + f.stem: 'data:image/png;base64,' + base64.b64encode(f.read_bytes()).decode() for f in sorted((root / 'art' / 'tiles').glob('*.png'))})
    # Biome board skins (v0.116, Q-316, big update plan row 9): art/biomes/<id>.png (tools/art-src/biomes.py), keyed 'biomes/<id>' (ui21.js skinSrc).
    title.update({'biomes/' + f.stem: 'data:image/png;base64,' + base64.b64encode(f.read_bytes()).decode() for f in sorted((root / 'art' / 'biomes').glob('*.png'))})
    # Campaign place skins (Dec 13 2026): art/places/<id>.png (tools/art-src/places.py), keyed 'places/<id>' (ui21.js skinSrc, V.PLACE_SKINS).
    title.update({'places/' + f.stem: 'data:image/png;base64,' + base64.b64encode(f.read_bytes()).decode() for f in sorted((root / 'art' / 'places').glob('*.png'))})
    return ('<script type="application/json" id="art-map">' + json.dumps(art) + '</script>\n'
            + '<script type="application/json" id="title-art">' + json.dumps(title) + '</script>\n'), art, skipped

def build(page, folder, tables, prefix):
    src = (root / page).read_text()
    out = re.sub(r'<script (?:type="text/later" )?src="(src/[^"]+)"></script>', inline_script, src)
    out = re.sub(r'<link rel="stylesheet" href="(src/[^"]+)">', inline_css, out)
    out = re.sub(r'(<link rel="(?:apple-touch-)?icon"[^>]*href=")(art/[^"]+)(">)', inline_icon, out)
    embed = ''
    for key, f in tables.items():
        t = (root / folder / f).read_text().replace('</', '<\\/')
        embed += f'<script type="text/csv" id="{prefix}{key}">\n{t}</script>\n'
    a, art, skipped = art_embed()
    return out.replace('<!--CSV-->', embed + a), art, skipped

JS_PIECE = re.compile(r"""//[^\n]* | /\*.*?\*/ | '(?:\\.|[^'\\\n])*' | "(?:\\.|[^"\\\n])*" | [A-Za-z_$][\w$]* | \d[\w.]* | \s+ | .""", re.S | re.X)
JS_REGEX = re.compile(r'/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\[\n])+/[a-z]*')
BEFORE_REGEX = set('return typeof case in of delete void throw new else do instanceof yield await'.split())  # a word before a regular expression; after any other, / divides

def js_bare(s):
    """JavaScript without its comments. A comment leaves its line breaks, so an error still names the line it has in src."""
    out, i, last, braces = [], 0, '', []  # last: the last piece that is code. braces: one entry a {, true when it opened inside a template string
    def template(i):  # the text of a template string from i on, up to its closing ` or the ${ that goes back to code
        j = i
        while s[j] != '`' and not s.startswith('${', j): j += 2 if s[j] == '\\' else 1
        inside = s[j] == '$'; braces.extend([True] if inside else []); j += 2 if inside else 1
        out.append(s[i:j]); return j, '{' if inside else '`'
    while i < len(s):
        if s[i] == '/' and s[i + 1:i + 2] not in ('/', '*') and (last in BEFORE_REGEX or not (last[-1:].isalnum() or last[-1:] in tuple('_$)]}`\'"'))):
            t = JS_REGEX.match(s, i).group(); out.append(t); i += len(t); last = ')'; continue
        t = JS_PIECE.match(s, i).group(); i += len(t)
        if t[:2] in ('//', '/*'):
            if out and s[i:i + 1] in ('\n', ''): out[-1] = out[-1].rstrip(' \t')
            out.append('\n' * t.count('\n') or ' ' * (s[i:i + 1] not in ('\n', ''))); continue
        out.append(t)
        if t.isspace(): continue
        last = t
        if t == '`': i, last = template(i)
        elif t == '{': braces.append(False)
        elif t == '}' and braces.pop(): i, last = template(i)
    return ''.join(out)

def css_bare(s):  # a style sheet without its comments; text in quotes stays as it is
    return re.sub(r'''"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|/\*.*?\*/''', lambda m: m.group() if m.group()[0] != '/' else '\n' * m.group().count('\n'), s, flags=re.S)

def bare(f):
    return (js_bare if f.endswith('.js') else css_bare)((root / f).read_text())

def inline_script(m):
    js = bare(m.group(1)).replace('</script', '<\\/script')
    return f'<script>\n{js}\n</script>'
def inline_icon(m):  # the browser tab's and the home screen's icon ride inside the single file too
    return m.group(1) + 'data:image/png;base64,' + base64.b64encode((root / m.group(2)).read_bytes()).decode() + m.group(3)
def inline_css(m):
    return '<style>\n' + bare(m.group(1)) + '\n</style>'

def site(to):
    """The game's page as a folder: what index.html names and what the game fetches while it runs, and nothing else of the repository."""
    shutil.rmtree(to, ignore_errors=True); to.mkdir(parents=True)
    page = (root / 'index.html').read_text(); (to / 'index.html').write_text(page)
    for f in re.findall(r'(?:src|href)="(src/[^"]+)"', page):
        (to / f).parent.mkdir(parents=True, exist_ok=True); (to / f).write_text(bare(f))
    for d in ('data/v21', 'art', 'audio'): shutil.copytree(root / d, to / d, ignore=shutil.ignore_patterns('README.*', '.*', 'placeholders'))

(root / 'dist').mkdir(exist_ok=True)
out, art, skipped = build('index.html', 'data/v21', tables_v21(), 'csv21-')
(root / 'dist' / 'index.html').write_text(out)
frag = re.sub(r'<!doctype html>\s*<html[^>]*>\s*<head>\s*', '', out, flags=re.I)
frag = re.sub(r'<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*', '', frag)
frag = re.sub(r'</head>\s*<body>', '', frag).replace('</body>\n</html>', '')
(root / 'dist' / 'merchant-artifact.html').write_text(frag)
site(root / 'dist' / 'site')
print('built dist/index.html', len(out) // 1024, 'KB,', len(art), 'art images' + (', skipped (not 64x64): ' + ', '.join(skipped) if skipped else ''))
