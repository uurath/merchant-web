Version: 0.119

## v0.119 A Versus merchant who falls in the Planning phase leaves that turn's fight (Dec 13 2026, Q-318)

Bug found Dec 13 2026 in the bounded bug hunt (Jacob, Dec 13 2026: "look for bugs"; known from the Versus seats thread). In Versus
the turn's pairings are set at the Start of Turn, so a merchant felled in the Planning phase (an empty-deck draw from a card played
then, such as a Peasant's draw) or one who forfeits still fought that turn: in the repro (5 seats, seed 7) seat 4 fell on turn 4,
fought seat 1, lost, its Trading Post went from 0 to -7, and seat 1 was paid a win. A fallen merchant takes no more turns (v0.52),
so this was never the rule.
- Old rule text (rules doc, Versus): "Forfeiting counts as a knockout and the others play on." Nothing said what happens to a
  fight whose merchant falls after the pairings are set.
- New (Claude's draft, Q-318, RULED A by Jacob Dec 12 2026, 10:56 PM Vancouver: "they fight someone else"): a merchant who falls or forfeits in the Planning phase leaves that turn's fight and takes no
  more damage. The rivals it leaves alone meet each other, a merchant who was due to fight a ghost takes one of them instead, and
  one left over fights a ghost of another standing merchant, as the odd one out always does. A ghost copied from a fallen board is
  copied from another standing merchant. Monster turns and two-seat games were never affected.
- Engine: `mendPairs` in src/v21/engine.js, run after a knockout or forfeit in the Planning phase (so the screen shows the new
  rival before you press Ready) and again before the fights. It draws from the seed only when someone has fallen, so every other
  game and every saved replay plays exactly as before.
- Sims: 300 Versus tables (5 seats, boss brain, tools/ffa-sims.js) read identically before and after, because the bots never fall
  in the Planning phase; the Leader ladder is two-seat and untouched by construction.
- Tests: three checks in tests/v21.js replay the bug (they fail on v0.117: the fallen seat fights and goes to -7).
