#!/usr/bin/env python3
"""Export the Merchant Workbook (an .xlsx download) into data/v21/*.csv.
Usage: python3 tools/export_v21.py <workbook.xlsx>
Cards and the deck tabs have no ID column in the workbook, so the ID is the card name in kebab case
(art/<id>.png). A few IDs keep their old spelling so Leader Starting Cards still match."""
import csv, re, sys, pathlib, openpyxl
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'data' / 'v21'
out.mkdir(parents=True, exist_ok=True)
wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
def slug(name):
    s = name.lower().replace("'", '').replace('&', 'and')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
ALIAS = {'lumidia-the-culling': 'lumidia-of-the-culling', 'the-kings-guard': 'kings-guard'}
cid = lambda n: ALIAS.get(slug(n), slug(n))
TABS = {'Leaders': 'leaders.csv', 'Cards': 'cards.csv', 'Trade Routes': 'trade-routes.csv', 'Monsters': 'monsters.csv', 'Neutral Monsters': 'monsters.csv',
        'Biomes': 'biomes.csv', 'Resources': 'resources.csv', 'Roguelike Effects': 'roguelike-effects.csv', 'Backlog': 'backlog.csv', 'Guilds': 'guilds.csv', 'Test Decks': 'test-decks.csv',
        'Factions': 'factions.csv',  # v0.76 (Q-241 to Q-266): the six Factions
        'Leader Decks': 'leader-decks.csv',  # Q-363: the Standard deck of every Leader without a Test Deck, the same columns
        'Themed Decks': 'themed-decks.csv',  # v0.85 (Q-274): Deck, Leader (name), Card (name), Copies, Notes
        'Starter Decks': 'starter-decks.csv',  # v0.175 (Q-355): one starter deck a Faction, the same columns
        'Regions': 'regions.csv',  # Dec 10 2026: the world map's geography sheet (regions, places, rivers); layout lives in data/v21/world-map.json
        'Achievements': 'achievements.csv',  # v0.115 (Q-315): the achievements list
        'Skins': 'skins.csv',  # v0.158 (Q-345): Field of Play skins and the achievements that unlock them
        # Dec 14 2026 (HK review item 13): the campaigns and their chapters as rows (docs/CHAPTERS.md); staging stays in data/v21/campaign-scripts.json
        'Campaigns': 'campaigns.csv', 'Chapters': 'chapters.csv', 'Chapter Fights': 'chapter-fights.csv', 'Chapter Foes': 'chapter-foes.csv',
        'Chapter Turns': 'chapter-turns.csv'}
def cell(v):
    if v is None: return ''
    if isinstance(v, float) and v.is_integer(): return str(int(v))
    return str(v).strip()
for tab, fname in TABS.items():
    if tab not in wb.sheetnames: continue  # the Monsters tab was Neutral Monsters until v0.49; export whichever name the workbook has
    ws = wb[tab]
    rows = [[cell(v) for v in r] for r in ws.iter_rows(values_only=True)]
    rows = [r for r in rows if any(r)]
    hdr = rows[0]
    while hdr and not hdr[-1]: hdr = hdr[:-1]
    body = [r[:len(hdr)] + [''] * (len(hdr) - len(r)) for r in rows[1:]]
    if 'Secret' in hdr:  # secret lore stays in the sheet: this repository is public, and tests/data.js fails when a secret comes back
        keep = [i for i, h in enumerate(hdr) if h != 'Secret']
        hdr = [hdr[i] for i in keep]; body = [[r[i] for i in keep] for r in body]
    if tab == 'Cards' and 'ID' not in hdr:
        hdr = hdr + ['ID']; body = [r + [cid(r[0])] for r in body]
    if tab == 'Cards':
        # Notes and Source are workbook history that nothing in the game reads: they go to cards-notes.csv, which the game never
        # loads, so a player does not download them (Dec 15 2026 audit, easy win 2). The workbook keeps both columns.
        side = [hdr.index('Name'), hdr.index('ID')] + [hdr.index(h) for h in ('Notes', 'Source') if h in hdr]
        with open(out / 'cards-notes.csv', 'w', newline='') as f:
            w = csv.writer(f, lineterminator='\n'); w.writerow([hdr[i] for i in side]); w.writerows([[r[i] for i in side] for r in body])
        keep = [i for i, h in enumerate(hdr) if h not in ('Notes', 'Source')]
        hdr = [hdr[i] for i in keep]; body = [[r[i] for i in keep] for r in body]
    if tab in ('Test Decks', 'Leader Decks'):  # a Total column beside them is for whoever edits the sheet, and stays there
        hdr = ['Deck', 'Card', 'Copies', 'Notes']
        body = [r[:4] for r in body if r[0] and r[1] and r[2]]
        body = [[r[0], cid(r[1]), r[2], r[3]] for r in body]
    if tab in ('Themed Decks', 'Starter Decks'):
        hdr = ['Deck', 'Leader', 'Card', 'Copies', 'Notes']
        body = [r[:5] + [''] * (5 - len(r[:5])) for r in body if r[0] and r[1] and r[2] and r[3]]
        body = [[r[0], r[1], cid(r[2]), r[3], r[4]] for r in body]
    with open(out / fname, 'w', newline='') as f:
        w = csv.writer(f, lineterminator='\n'); w.writerow(hdr); w.writerows(body)
    print(fname, len(body), 'rows')
