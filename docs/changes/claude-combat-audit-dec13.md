Version: 0.122

## v0.122 Combat audit fixes (Dec 13 2026, Q-321)

From Jacob's ask of Dec 13 2026 ("Audit the combat and the math; look for bugs, things not culminating correctly (stacked stat buffs), the correct effects going off, etc. One I am worried about would be the biome buffs/debuffs not actually working in combat."). Thread "Audit combat math and effects". Three engine fixes that make fights do what the rules doc and the cards already say; the design calls the audit found are Q-321 (open).

Biome Combat works. Instrumented bot games (2,780 fights: Versus 1 rival, Versus 5 seats, Wild Roads and every campaign chapter, the prologue trail included) all ran with the Leg's own Biome line, on every kind of unit: Leaders, Retainers, Heroes, Army Stacks, Monsters and the Tokens made as the fight starts. New tests in tests/v21.js prove it on a Versus road (Amberdeep Pass, three Biomes), on Wild Roads, and in campaign chapter 1 (the Desert: every unit on both sides fights with 10% less Health than the same fight off the Desert).

Fixes:
- Planning preview shows the Biome line (screen only). Old: the Planning screen's preview fight and unit numbers left the Leg's Biome line out (King Dom on a Harbour Leg showed 24 Attack and fought with 26), which made the Biome look like it did nothing. New: the preview runs with the same line the fight uses.
- Biome lines on Tokens made mid-fight. Old: a Token summoned once the fight was under way (Bone Caller's Bonebound, a death summon) fought at its printed numbers, while a Token made as the fight starts took the line. New: it takes the line as it is made (Haunted Graveyard: a Bonebound fights with 11 Attack, not 10; the Desert: 45 of 50 Health). Rules doc, Biome Combat: "every Biome has one Combat line that changes every fight on it ... for both sides"; about 27% of mid-fight Tokens in the sample stood on a line that names them.
- Stake and Silver against the Ancient King's Raise. Old: Hodric Palebane's kill stopped every save and revive but the Ancient King's Raise, which brought the staked unit back. New: a unit Hodric kills is marked and the Raise passes it over, as his card says ("a unit he kills can't rise again"). The Hodric Passive spec now checks the Raise too.
- Bleed while stunned. Old: a stunned unit stopped bleeding (Gorblash's Mountain Slam paused Krugg and Mawl's Splinter Spin bleed), and a unit its bleed killed could still pulse or cast that tick. New: the bleed keeps its once-a-second beat through a stun and a unit it kills does nothing more.
- Hardening, no change in play: a Biome Focus line only ever adds Focus (it could have taken a full starting bar down to one short; no unit starts full and is named by one today).

Fuzz: 3,285 fights with event checks (no NaN, no Health over the top, no heal or cast by a dead unit, no unit dying twice without a rise, winners match the survivors). Ladder (30 a seat, eco v eco, 5,460 games) main v0.119 to v0.122: every Leader within 1 point (Symbrollic 59 to 58, Rockbomb 51 to 52, the rest unchanged), average turn 13.0 both. Guard: King Dom 47%, turn 14.4.
