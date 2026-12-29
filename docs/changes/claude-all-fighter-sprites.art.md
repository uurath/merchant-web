## Everything else that fights as battle figures (Dec 29 2026)

From Jacob, Dec 29 2026 ("make sprites and animations for anything else that needs it"). tools/art-src/sprites.py draws the 81 fighters that were still portrait Chips: 64 Army cards and Tokens and 17 Monsters, six frames each, from their 64 px portraits. Placeholders until Sarah signs off, like every code sprite.

- Each group has a prefix for its own parts: `rd_` mounted units and engines, `hu_` Humans, Elves and the road, `dw_` Dwarves, `og_` Orcs and Goblins, `bl_` the Blightborne, `mo_` Monsters.
- 48 x 40: every Cavalry and Artillery card, and Ogre Bruiser, Hill Troll, Bone Hulk, Bark Treant, Kraken Spawn and Giant Crab. The rest are 32 x 32.
- A mounted unit is one plan, `rd_rider`: a mount (horse, ram, stag, boar, bonehorse), its cloth or barding, and a rider a size smaller than a man on foot.
- Drawn without a portrait, from the name and the card's text: Harrow Knight, Harrow Blight, Blight Knight, Blight Spectre, Aimless Retainer, Hill Troll, Pit Champion. When their icons are drawn, card and figure have to agree.
- `fallen=dict(...)` in a spec changes the figure for the down frame only: ground cover left out (or it lies on its side with the body), a prop dropped, the arms slack.
- Learned: a weapon has to be held in every frame, and its head and haft drawn as one piece, or it comes apart at 32 px; keep one blade shape from rest to blow; an effect ends inside the frame with a front of its own, never at the frame's edge; a light trail over the face reads as the unit being hit; a smooth upright tube with a round end needs a bend.
- Drive: Merchant Art/Unit Sprites.
