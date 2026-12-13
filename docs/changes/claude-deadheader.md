Version: 0.120

## v0.120 The Deadheader, a Legendary Technology; Eldewyhen retitled; the Chancellor in the lore (Dec 13 2026, Q-319)

From Jacob, Dec 13 2026 (thread "Draft the Chancellor and The Deadheader"): the Chancellor, the Merchant Guild's highest ranked official,
carries the legendary elven-forged blade The Deadheader, which gives its wielder a sense of fortune and things to come. His picks on the
drafts doc (https://claude.ai/artifact/VjzPsnjERm4iV59s7pmL5X), 15:26 UTC: "1a" (Hesper Calendre), "2a" (the hooked pruning blade), his
origin and lore for the blade ("it was forged as a gift to the Flower Guild for aiding the elves against the dark forces of Aximandor. The
Deadheader is said to resonate with the voices of the undying realm and those who wield it speak of visions. It glows and pulses a
pink/reddish hue when a great evil is near. It is a priceless artifact"), "4 change it" (Eldewyhen's title) and "5 yes, a legendary card".

New card (Claude's draft numbers, Q-319; Status Drafting, so it plays):
- The Deadheader. Neutral, Merchant Guild, Technology (Armament), Legendary, 7 Gold, Upkeep 0, Max Stack 1.
- Passive: Your Leader gets 4 more Attack, and 4 more again in a fight against any Blightborne unit.
- Start of Turn: Scry 2.
- The visions are the Scry; the glow is the second 4 Attack. "Any Blightborne unit" is read by race on the other side of the fight: a
  Leader, Hero, Army, Token or Monster (the Ancient King, Theratrix, the Blightborne Monsters of the Routes); a Mercenary Knight's every-race
  bonus does not wake it. In such a fight the Leader also carries `glow: 'evil'` for the replay (no screen shows it yet).
- Gold math: 7 Gold once, then nothing (about one and a half turns of Base Income). +4 Attack is +31% on Thibault and Eldewyhen (13),
  +18% on Symbrollic (22), +21% on Farhollow (19); +8 against the Blightborne. Scry 2 a turn is two Lens Crafter looks (Epic, Scry 1).
- Engine: `leaderAttack`, `evilAttack` and `scry` in `V.CARD_FX['the-deadheader']`; `leaderAttack` in applyMods, `evilAttack` in a new
  `evilGlow` (engine.js) at all four fight setups (trail, Monster round, paired fight, ghost). Bot roles: `leaderAttack` and `evilAttack`
  join the support group (the card reads as economy, from its Scry).

Sims (tools/leader-sims.js 30, eco v eco, main v0.119; one copy in each Merchant Guild deck: Thibault for a Tempered Blades, Symbrollic for
a Rally, Eldewyhen and Farhollow for the Tome of Many Roads to stay at 4 Legendaries):
- Before: Ancient King 62, Eldewyhen 61, Symbrollic 59, Goldraham 56, Gorblash 53, Rockbomb 51, Skreellem 51, Thibault 49, Farhollow 49,
  Corvin 48, Theratrix 46, Kari 41, King Dom 40, Illendhevar 35.
- After: Ancient King 62, Eldewyhen 60, Symbrollic 57, Goldraham 55, Gorblash 52, Skreellem 52, Rockbomb 52, Thibault 50, Corvin 49,
  Farhollow 48, Theratrix 46, Kari 41, King Dom 41, Illendhevar 35. Every Leader within 2 points, inside the noise.
- The card: played in 84 to 91% of the games it is drawn, first on turn 7 to 8; drawn delta Thibault -6, Eldewyhen -3, Farhollow -1,
  Symbrollic +4 (each +-4): a middling Legendary, like the Crown Charter and the Tome of Many Roads, below the Caravan Master. The four
  Merchant Guild Leaders went 239-240 against the Ancient King and Theratrix (237-243 before). No deck in data/v21 runs it yet.
- Reports: /mnt/project-files/merchant-chancellor/ladder-before-deadheader.txt and ladder-with-deadheader.txt.

Eldewyhen's title (leaders.csv, Leaders tab C5): old "Merchant Guild Head", new "Guildmistress of the Lightwood" (Claude's draft title;
she keeps the Guild's houses in the Forest Elf kingdoms and answers to the Chancellor). Her glossary line says so.

Lore (glossary.csv and the Luminara Lore Glossary Sheet rows 55, 78 and 193 to 198; guilds.csv and the Guilds tab I2):
- Merchant Guild, old: "...keeps its mainland harbour at the Anvaril's mouth. Gold is its creed..."; new: "...keeps its mainland harbour
  at the Anvaril's mouth. Over every house sits the Chancellor, who carries The Deadheader, the elven blade the Flower Guild was given; in
  Merchant's day the seat is Hesper Calendre's. Gold is its creed..."
- New rows: The Deadheader (Relic, Jacob's lore in in-world prose), Chancellor of the Merchant Guild (Term), Hesper Calendre (Character),
  and Claude's drafts the Founders' Table, the Bloomhall and House Calendre (Larkspire and Asphodane named inside the Founders' Table row).
- "The undying realm" is Jacob's phrase, kept lowercase with no row of its own until he names it.

Art: `hesper-calendre` and `the-deadheader` (see the art note). Tests: two specs in tests/card-specs.js (Leader Attack, the Blightborne
glow and its misses, Scry 2), docs/CARD-COVERAGE.md, the Legendary counts in tests/v21.js (19 to 20 by rarity, 15 to 16 live).
