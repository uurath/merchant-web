Version: 0.151

## v0.151 Starmetal gives 20% Army Attack; Curseglass's Shatter is free (Dec 16 2026, Q-327 follow-up)

From Jacob, Dec 16 2026 (18:38 UTC, 11:38 AM Vancouver, in the project chat), answering the Q-327 follow-up buff sims (Q-327 item 3 B: "sim a few Curseglass buffs in the next balance pass"; he asked for Starmetal at 15% and 20% beside them, "1a"): "1c / 2b". No new question.

- Starmetal, 1 C. Was (v0.130 to v0.150): "Your Army units have 10% more Attack." Now: "Your Army units have 20% more Attack." (armyAttackPct 0.2; still at least 1 point, not Heroes or Retainers). Why: at 10% it sat mid-pack among the Resources; 20% gives the story's metal a small edge, level with Fertilizer and Truffles and still below Silk and Gold.
- Curseglass, 2 B. Was (v0.113 to v0.150): "Shatter: your units have 50% more Attack this fight; at the End Phase pay 9 Gold, into Debt if need be." Now: "Shatter: your units have 50% more Attack this fight." (no shatterCost; the Upkeep screen shows no Shatter row and the log names no cost). Why: the 9 Gold put Curseglass below holding no Resource at all; its risk stays in its Debt passive (in Debt your units have 20% more Attack, and Debt damage to your Trading Post is doubled). The bot now uses Shatter at the first fight that counts from turn 4, like Iron's Forge.
- The sims behind the picks (one copy from turn 1, King Dom v Theratrix, eco v eco, 400 games, on v0.148): no Resource 28%, Gold 45%, Silk 39, Fertilizer 37, Truffles 37, Wheat 33, Amber 33, Amethyst 31, Iron 30, Spices 30, Salt 29. Starmetal at 10/15/20/25/30/40% Army Attack: 33/35/37/38/39/44%. Curseglass as it was 25%; Shatter at 5 Gold 26%, free 31%, +75% Attack 27%, Debt passive at 35% 25%, Debt damage not doubled 26%, +15% Army Attack always with a 5 Gold Shatter 33%.

Build: rules.js (starmetal armyAttackPct 0.2; curseglass active { shatter: 0.5 }), engine.js (the Shatter log names a cost only when there is one), bot.js (comment), resources.csv (Starmetal's Passive, Curseglass's Active, both rows' Source and Notes), tests/v21.js and tests/card-specs.js.
