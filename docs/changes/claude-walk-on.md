Version: none

## The walk-on: an establishing shot at the start of every game (Dec 16 2026, screen only, no version)

From Jacob, Dec 16 2026 ("I also want a bit of a travel scene when a game starts, even in versus, the Leader and Retainer should walk out to their
spots on the battlefield to give the perspective of movement or travel along the road", then "Short yes but not skippable since it would only play
once at the very beginning, before the first round ... kind of like an establishing shot", then on the first cut "I need the sprites to actually
physically walk the tiles as if combat were active. they're also going too fast"). Once a game, before the first round, the opening fight's Chips walk
onto the battlefield hex by hex, the way a fight moves them: yours up from past the bottom edge, the Monsters (or a chapter's foes) down from past
the top half a step later, each side as one block marching up (or down) its columns so no Chip crosses another, and they halt on their hexes. Then
the turn 1 threat bubble shows. No rule or number changes.

- New src/v21/ui-arrive.js (M.ARRIVE): the plan (how many hexes each side walks, when it sets off), the state in app.arrive, the step timer, and
  each Chip's hex and style while it walks.
- Pace: a step is a fight's move, rules.js moveTime (0.8 s a hex) at 1x whatever fight speed is set; each step the Chip is sent to the next hex and
  slides there (the same .u left/top transition a fight uses). On the standard board your front row walks 4 hexes: about 3.2 s, and about 4.3 s from
  the road card's Set out to the bubble. A deeper board walks further (chapter 3's long board: 6 hexes, about 5 s).
- Where it plays: Versus and every chapter whose turn 1 opens on the threat bubble (the walk runs when the bubble's turn comes, the bubble after it).
  A storied chapter whose turn 1 opens on its own intro (chapters 1 to 8 today) walks its Chips on at that intro's show beats in place of their
  fade-in, so the script keeps its order and lines; its add and walk beats are untouched. Never on a trail chapter (the prologue stages its own
  entrances), a resumed game or a ?noscenes test page. It plays after the loading screen and the scene cards, never with them.
- Behind the story and road cards the board no longer shows the opening Chips already standing (they have not arrived yet).
- Not skippable; the bubble's Begin combat waits for it. Calm motion on: no walk, everyone stands in place and the bubble shows at once. Calm stays
  off by default.
- Looks: the board clips the Chips until they step onto it and names wait until everyone stands. With ?sprites=1 a Leader with a walk strip
  (sprites.py WALKERS: Prince Thibault) loops his stride, one a step, and stands once he arrives; other figures move as they do in a fight. No new art.
- Tests: tests/v21.js "walk-on" checks (step pace, each side's start and steps, the hex a Chip is on as the clock runs, hide then walk, Calm, later
  turns, storied show beats, the hooks); tests/ffa-shots.js plays a Versus opening at full pace on a phone and checks the Chips walk on with no
  bubble, the bubble a few seconds later with everyone home, and with Calm motion no walk at all.
