Version: none

## The walk-on: an establishing shot at the start of every game (Dec 16 2026, screen only, no version)

From Jacob, Dec 16 2026 ("I also want a bit of a travel scene when a game starts, even in versus, the Leader and Retainer should walk out to their
spots on the battlefield to give the perspective of movement or travel along the road", then "Short yes but not skippable since it would only play
once at the very beginning, before the first round ... kind of like an establishing shot"). Once a game, before the first round, the opening fight's
Chips walk onto the battlefield: yours up from the bottom edge, the Monsters (or a chapter's foes) down from the top a beat later, each side as one
block in its formation so no Chip crosses another, and they halt on their hexes. Then the turn 1 threat bubble shows. No rule or number changes.

- New src/v21/ui-arrive.js (M.ARRIVE): the plan (where each Chip starts, when it sets off), the state in app.arrive, and the Chip's class and style.
  Timing: your side sets off 0.25 s after the road card (the curtain clears first), walks 1.3 s; the other side sets off 0.45 s later; everyone
  stands 0.25 s, then the bubble. About 2.25 s from the road card's Set out to the bubble.
- Where it plays: Versus and every chapter whose turn 1 opens on the threat bubble (the walk runs when the bubble's turn comes, the bubble after
  it). A storied chapter whose turn 1 opens on its own intro (chapters 1 to 8 today) walks its Chips on at that intro's show beats in place of their
  fade-in, so the script keeps its order, lines and pace; its add and walk beats are untouched. Never on a trail chapter (the prologue stages its own
  entrances), a resumed game or a ?noscenes test page. It plays after the loading screen and the scene cards, never with them.
- Behind the story and road cards the board no longer shows the opening Chips already standing (they have not arrived yet).
- Not skippable; the bubble's Begin combat waits for it. A tap, a redraw or the Pause menu mid-walk never sends a Chip back to the edge (each walk
  carries on from a negative delay). Calm motion on: no walk, everyone stands in place and the bubble shows at once. Calm stays off by default.
- Looks: the board clips the Chips until they step onto it, names wait until everyone stands, each Chip bobs a footfall every 0.32 s; with
  ?sprites=1 a figure bobs on its base and a Leader with a walk strip (sprites.py WALKERS: Prince Thibault) steps through his walk frames and ends
  on his stance. No new art.
- Tests: tests/v21.js "walk-on" checks (the plan's geometry and timing, hide then walk, Calm, later turns, storied show beats, a redraw mid-walk,
  the hooks); tests/ffa-shots.js plays a Versus opening at full pace on a phone and checks the Chips walk on with no bubble, the bubble about 2 s
  later with everyone home, and with Calm motion no walk at all.
