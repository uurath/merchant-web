#!/usr/bin/env python3
"""Build the "Merchant Scenes" Sheet as an .xlsx from data/v21/scenes.csv (upload it to Drive as a Google Sheet).
Usage: python3 tools/scenes_sheet.py <out.xlsx>

Made once on Dec 12 2026 to create the Sheet in the Drive folder "merchant"; kept so the layout is written down and the Sheet can be rebuilt.
Day to day the Sheet is the source and tools/export_scenes.py brings it back (docs/SCENES.md). One tab per Tab value, in file order, after
Start Here. Columns: Speaker | Text now | New text | Notes | Kind | Status | ID. Rows of Kind Scene are headers (where and when the lines
below play), shaded parchment; New text is pale gold to invite typing, and a row whose New text is filled turns gold."""
import csv, pathlib, sys
from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill

root = pathlib.Path(__file__).resolve().parent.parent
GREEN, PARCH, PALE, GOLD, INK = '2E4A2E', 'EADDB6', 'FBF5E2', 'F3D27A', 'FBF3DC'
HEAD = ['Speaker', 'Text now', 'New text', 'Notes', 'Kind', 'Status', 'ID']
WIDTH = {'A': 16, 'B': 46, 'C': 46, 'D': 30, 'E': 22, 'F': 18, 'G': 24}
START = [
    ('Merchant Scenes', 'title'),
    ('Every line the campaign scenes show: dialogue, tutorial prompts, title cards, fight names, hints, briefings, Ledger lines and the '
     'loading screens\' lore. The game reads these words from this Sheet (exported to data/v21/scenes.csv in the merchant-web repo).', ''),
    ('', ''),
    ('How to edit', 'head'),
    ('1. Open a chapter tab (Prologue, Ch 1 to Ch 8). Each row is one line, in the order it plays. The shaded rows say where and when the '
     'lines below them play.', ''),
    ('2. To change a line, type the new words in New text, beside it. Leave Text now as it is. The row turns gold so it is easy to find.', ''),
    ('3. To cut a line, type cut in New text.', ''),
    ('4. Anything else (add a line, change who says it, move it, ask a question): write it in Notes on the nearest row.', ''),
    ('5. Tell Claude "apply my scene edits". Claude puts them in the game in one pull request, then copies your words into Text now, '
     'clears New text and writes the date and the pull request in Status.', ''),
    ('', ''),
    ('Good to know', 'head'),
    ('Don\'t add or delete rows, and leave Kind and ID alone: the game finds each line by its ID. Text now, Kind and ID warn before an edit.', ''),
    ('{home} and {cut} are filled in by the game: {home} is Caravan or Trading Post, {cut} names the cards a chapter\'s betrayal took. '
     'Keep them where the line still needs them.', ''),
    ('Names of people and places (Thibault, Wellsend, Borguth) live in the Luminara Lore Glossary. Ask Claude in Notes before renaming one.', ''),
    ('Numbers in tutorial lines describe the rules (100 Gold in the purse, +1 Attack per 10 Gold). Changing a number there changes a rule, '
     'so put it in Notes. A Purse label (Tip: 20) must match the Gold the scene takes.', ''),
    ('Loading screens holds each Trade Route\'s Lore from the Merchant Workbook: an edit there is copied to the workbook too.', ''),
    ('Shared holds lines more than one chapter uses (the Royal Coffers loan, why a system is locked). Campaigns holds the taglines and the '
     'playtest level\'s briefing.', ''),
    ('Status is Claude\'s column.', ''),
]


def main(out):
    rows = list(csv.DictReader(open(root / 'data' / 'v21' / 'scenes.csv', newline='')))
    wb = Workbook()
    ws = wb.active; ws.title = 'Start Here'
    ws.column_dimensions['A'].width = 90
    for i, (t, kind) in enumerate(START, 1):
        c = ws.cell(i, 1, t or None); c.alignment = Alignment(wrap_text=True, vertical='top')
        if kind == 'title': c.font = Font(name='Arial', bold=True, size=16, color=GREEN)
        elif kind == 'head': c.font = Font(name='Arial', bold=True, size=12, color=GREEN)
        else: c.font = Font(name='Arial', size=11)
    tabs = []
    for r in rows:
        if r['Tab'] not in tabs: tabs.append(r['Tab'])
    for tab in tabs:
        ws = wb.create_sheet(tab)
        ws.append(HEAD)
        for c in ws[1]:
            c.font = Font(name='Arial', bold=True, color=INK); c.fill = PatternFill('solid', fgColor=GREEN)
            c.alignment = Alignment(vertical='center')
        for r in (x for x in rows if x['Tab'] == tab):
            ws.append([r['Speaker'] or None, r['Text'], None, None, r['Kind'], None, r['ID']])
            n = ws.max_row
            for col in range(1, 8):
                c = ws.cell(n, col); c.font = Font(name='Arial', size=10, bold=r['Kind'] == 'Scene', color='5A4632' if col in (5, 6, 7) else '000000')
                c.alignment = Alignment(wrap_text=col in (2, 3, 4), vertical='top')
                if r['Kind'] == 'Scene': c.fill = PatternFill('solid', fgColor=PARCH)
                elif col == 3: c.fill = PatternFill('solid', fgColor=PALE)
        for k, w in WIDTH.items(): ws.column_dimensions[k].width = w
        ws.freeze_panes = 'A2'
        last = max(ws.max_row, 2) + 50
        ws.conditional_formatting.add(f'A2:G{last}', FormulaRule(formula=['LEN($C2)>0'], fill=PatternFill('solid', fgColor=GOLD, bgColor=GOLD)))
    wb.save(out)
    print(out, len(rows), 'rows in', len(tabs), 'tabs')


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
