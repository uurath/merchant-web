Version: none

## Leader sprites: slimmer builds and signature features (Dec 15 2026, no rules change)

From Jacob, Dec 15 2026 ("I think Prince Thibaults body might be too big, he looks fat. I was thinking for Leaders since they require a unique sprite you could exemplify one or two features of them, Prince Thibault has his hat and his sword, etc."): the four Human Kingdoms campaign Leader sprites redrawn behind the same `?sprites=1` switch. Screen only: no card, rule or number changes.

- Why Thibault read as fat: a Leader was the stock 32 px figure scaled by 1.25, so the stock torso (wider at the hips) and a full beard grew with it.
- tools/art-src/sprites.py learned four things a Leader can use:
  - `build`: the torso outline. `slim` is a V from the shoulders to a narrow waist, `broad` has wide shoulders, `stock` is every other unit (unchanged).
  - `tall`: longer legs. Everything above the hips is raised and the feet stay on the ground.
  - `big`: signature features drawn bigger than life by zooming round a point (`Fig.zoom`), for the hat, the weapon, the back hand's thing or the coin sack. A big blade tilts forward rather than shrink where the 40 px frame runs out (`big_weapon`), so a raised sword never runs off the strip.
  - `poses`: a unit's own tweak of a stock pose.
- New parts: a `beret` hat (wide, slouched to the back, a band over the brow, a plume sweeping back), a trimmed beard (`beard_cut='trim'`), a coin `sack` with a cinched neck and tie (`coins='<ramp>'`; `coins=True` keeps the old gold lump), big orc tusks (`tusks='big'`) and iron spikes on a big club.
- Prince Thibault: slim and 1.5 design px taller, a trimmed beard so his face shows, a big green beret with the gold band and a long bone plume, and a longer sword with a gold guard, pommel and lit fuller. His loading-screen walker (walk-prince-thibault) follows.
- Corvin Blackpurse: slim and taller, a deeper hood, and a big black purse with a gold tie at his hip (the old purse sat in his back hand under the cloak, where nobody saw it).
- Odile the Turncoat: slim and a little taller, a bigger wide-brimmed hat with the green plume, and a gold coin sack at her hip. She now reads apart from Captain Odile Varrow, who keeps the stock build and red plume.
- Borguth: broad shoulders and taller, big tusks, and a bigger club with iron spikes held clear of his face.
- Every other strip is unchanged (sprites.py rewrote only these five). sprites.py --check, tests/art.js and tests/v21.js pass.
