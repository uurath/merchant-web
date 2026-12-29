Version: none

## A battle figure for everything that fights, and every caster makes its move (Dec 29 2026)

From Jacob, Dec 29 2026: "make sprites and animations for anything else that needs it". No rule, card or number changes. After the Leaders, Heroes and
Retainers, 81 cards, Tokens and Monsters still stood on the board as portrait Chips. Now nothing that fights does: every live Army card, Token and
Monster has a figure, in every mode and on both sides.

- 64 Army cards and Tokens: 18 Humans, Elves and wanderers, 12 Dwarves, 16 Orcs and Goblins, 18
  Blightborne. The Cavalry, the Artillery and the giants (Ogre Bruiser, Hill Troll, Bone Hulk) stand on the bigger frame.
- 17 Monsters, among them the Kraken Spawn, the Siren, the Giant Crab, the Bark Treant and the Drowned Monarch.
- Every caster moves. Only a ring, a blade or a shot used to pose the figure, so healers, drummers, horn blowers and summoners stood still while they
  cast, and a ring on an enemy posed the enemy. Now each cast is one move of its caster: a Leader's or Hero's own two ability frames, wind-up and strike
  for everyone else. The swing that fills the Focus bar lands in the same moment and used to cut the ability's pose off; now it leaves the figure alone.
- A war horn, a war cry and a banner (Goblin Hornblower, Orc Warlord, Crown Vanguard) showed coins, because they share Pay Day's code. They now send
  out a ring of sound and a glint on every ally. Pay Day itself still pays in coins. The Grave Piper's dirge shows umbral light, not leaves.
- Hodric Palebane's Stake Shot lost its bolt whenever it killed. It flies again.
- At 4x speed a caster still makes its move; before, only swings and knocks were shown there.
- Seven have no portrait yet, so their look is Claude's invention from the card's name and text, for Sarah and Jacob to change: Harrow Knight, Harrow Blight,
  Blight Knight, Blight Spectre, Aimless Retainer, Hill Troll and Pit Champion.

How it was checked: a reader who had not seen the names matched all 74 figures that have a portrait to it at phone size, 74 of 74. Another read all 486 frames,
and what was broken was redrawn: a javelin nobody held, a lantern hammer that came apart on the blow, a scythe that turned into an axe, a skull that vanished on
the wind-up, and falls that did not look like falls.

Code: tools/art-src/sprites.py, section "everything else that fights"; `fallen` in a spec says what changes when a figure lies down. src/v21/ui-fx.js: plan()
gives each cast one `cast` cue and marks the shots and leans of that moment `still`. tests/v21.js holds that every live Army card, Token and Monster has a strip of
the right size and that no two share one, and that the caster of every live ability makes one move. The strips add about 330 KB to the one-file build.
