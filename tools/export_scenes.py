#!/usr/bin/env python3
"""Export the "Merchant Scenes" Google Sheet (an .xlsx download) into data/v21/scenes.csv, applying Jacob's edits.
Usage: python3 tools/export_scenes.py <Merchant Scenes.xlsx> [--dry-run]

The Sheet (Drive folder "merchant") holds every line of the campaign scenes, one tab per chapter (Start Here explains it). Columns:
Speaker | Text now | New text | Notes | Kind | Status | ID. Jacob types new words in New text beside a line; "cut" there cuts the line; Notes
asks for anything else (add a line, change who says it). This tool writes scenes.csv (Speaker, Text, Kind, Tab, ID) with New text in place of
Text now wherever New text is filled, and prints what changed so the PR and the Sheet's Status column can name it. A route.<id>.lore line is
a Trade Route's Lore (the loading screens read trade-routes.csv): an edit to one is written to data/v21/trade-routes.csv as well, and the
workbook's Trade Routes tab must get the same words. A cut line stays out of scenes.csv, so tests/scenes.js fails until its beat leaves
the chapter data (data/v21/campaign-scripts.json or the chapter tables, docs/CHAPTERS.md). After the PR: copy each New text into Text now, clear New text, and write the date and PR in Status (docs/SCENES.md)."""
import csv, io, pathlib, re, sys
import openpyxl

root = pathlib.Path(__file__).resolve().parent.parent
data = root / 'data' / 'v21'
SKIP = {'Start Here'}
TOKENS = {'{home}', '{cut}'}  # ui-trail.js fills these in: where Debt hurts (Caravan or Trading Post), the cards a chapter's cut took

def cell(v):
    if v is None: return ''
    if isinstance(v, float) and v.is_integer(): return str(int(v))
    return str(v).strip()

def main(path, dry):
    wb = openpyxl.load_workbook(path, data_only=True)
    out, changed, cuts, notes, warn, seen = [], [], [], [], [], set()
    for ws in wb.worksheets:
        if ws.title in SKIP: continue
        rows = [[cell(v) for v in r] for r in ws.iter_rows(values_only=True)]
        rows = [r for r in rows if any(r)]
        if not rows: continue
        hdr = rows[0]
        if 'ID' not in hdr:
            warn.append(f'tab {ws.title}: no ID column, skipped'); continue
        col = {h: i for i, h in enumerate(hdr) if h}
        get = lambda r, h: r[col[h]] if h in col and col[h] < len(r) else ''
        for r in rows[1:]:
            rid = get(r, 'ID')
            if not rid: continue
            if rid in seen: warn.append(f'{ws.title}: duplicate ID {rid}'); continue
            seen.add(rid)
            old, new, kind = get(r, 'Text now') or get(r, 'Text'), get(r, 'New text'), get(r, 'Kind')
            if get(r, 'Notes') and not get(r, 'Status'):
                notes.append((ws.title, rid, get(r, 'Speaker'), old, get(r, 'Notes')))
            if kind == 'Scene':
                out.append([get(r, 'Speaker'), old, kind, ws.title, rid]); continue
            if new.lower() == 'cut':
                cuts.append((ws.title, rid, old)); continue
            text = new or old
            if new and new != old:
                changed.append((ws.title, rid, get(r, 'Speaker'), old, new))
                lost = {t for t in TOKENS if t in old and t not in new}
                if lost: warn.append(f'{rid}: the new words drop {", ".join(sorted(lost))} (the game fills it in; keep it unless the line no longer needs it)')
                if '—' in new: warn.append(f'{rid}: the new words have an em dash')
                if re.search(r'\{[a-z]+\}', new) and not set(re.findall(r'\{[a-z]+\}', new)) <= TOKENS: warn.append(f'{rid}: unknown {{token}} in the new words')
            out.append([get(r, 'Speaker'), text, kind, ws.title, rid])
    buf = io.StringIO(); w = csv.writer(buf, lineterminator='\n')
    w.writerow(['Speaker', 'Text', 'Kind', 'Tab', 'ID']); w.writerows(out)
    lore = {rid.split('.')[1]: new for (_, rid, _, _, new) in changed if re.fullmatch(r'route\.[a-z0-9-]+\.lore', rid)}
    if not dry:
        (data / 'scenes.csv').write_text(buf.getvalue())
        if lore:
            f = data / 'trade-routes.csv'
            rows = list(csv.reader(io.StringIO(f.read_text())))
            hi, li = rows[0].index('ID'), rows[0].index('Lore')
            for r in rows[1:]:
                if len(r) > max(hi, li) and r[hi] in lore: r[li] = lore[r[hi]]
            b = io.StringIO(); csv.writer(b, lineterminator='\n').writerows(rows); f.write_text(b.getvalue())
    print(f'scenes.csv: {len(out)} rows ({sum(1 for r in out if r[2] == "Scene")} scene headers){" (dry run, nothing written)" if dry else ""}')
    print(f'\nChanged lines: {len(changed)}')
    for tab, rid, who, old, new in changed: print(f'- {tab} {rid} ({who or "no speaker"}):\n    was: {old}\n    now: {new}')
    if cuts:
        print(f'\nCut lines: {len(cuts)} (remove their beats from data/v21/campaign-scripts.json or the chapter tables)')
        for tab, rid, old in cuts: print(f'- {tab} {rid}: {old}')
    if lore: print('\nTrade Route Lore changed (trade-routes.csv written; put the same words in the workbook Trade Routes tab, Lore column): ' + ', '.join(sorted(lore)))
    if notes:
        print(f'\nNotes for Claude: {len(notes)}')
        for tab, rid, who, old, note in notes: print(f'- {tab} {rid} ({who or "no speaker"}: {old}):\n    {note}')
    if warn:
        print(f'\nWarnings: {len(warn)}')
        for x in warn: print('- ' + x)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1: sys.exit(__doc__)
    main(args[0], '--dry-run' in sys.argv)
