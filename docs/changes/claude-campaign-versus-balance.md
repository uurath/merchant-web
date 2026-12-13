Version: none

## Desktop Campaigns and Versus pick balanced (Dec 13 2026, screen only)

From Jacob, Dec 13 2026, answering the bug hunt list: "3. okay" (the desktop Versus Leader pick scrolled) and "4. find a way to make it look nice and not off" (the desktop Campaigns chapter panel sat right of centre). Screen only, no rule change, no version bump.

- Campaigns on desktop now stacks like the phone: the campaign strip runs across the top in one row, the chapter panel sits under it, and the strip, the panel, its list, Play and Back all share the centre line (760 px column). Measured at 1280x800, 1366x768, 1024x768 and 1920x1080: every part 0 px off centre and no page scroll (on main the strip was 314 px left of centre and the panel, list and Play 125 px right). The chapter list keeps its own scroll box and a lower height cap when the Resources line shows, so Play and Back stay in the window. The briefing screen is unchanged and still centred.
- Versus Leader pick on desktop fits the window: the intro line and Random Leader (420 px) are centred, the Leader cards wrap in centred rows (3 a row under 1100 px wide, 4 above), the last short row is centred too, and the cards scroll inside their own box when a short window needs it (1024x768: 18 px inside the box). The page no longer scrolls (main: 8 px at 1280x800, 40 px at 1366x768, 105 px at 1024x768). On windows under 800 px tall a Leader's power line is cut to one line.
- Phones are unchanged.
- Tests: tests/ui21-shots.js measures the desktop Campaigns parts on the centre line and no page scroll; tests/ffa-shots.js measures the desktop Leader pick for no page scroll and a centred intro, Random Leader and card box. Both checks fail on main and pass here.
