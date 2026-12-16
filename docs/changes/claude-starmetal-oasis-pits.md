Version: 0.141

## v0.141 Starmetal only at Oasis Pits and not every game; the carried Starmetal works in the campaign; Curseglass is a Vorthyr relic (Dec 16 2026, Q-327 items 4 and 5 ruled B)

From Jacob, Dec 15 2026 (7:17 to 7:21 PM Vancouver), in the Rare Resources thread: "Starmetal is only found in the mucky earth at the bottom of Oasis Pits. And its not always garunteed." and "Starmetal gives its effect in the campaign too". Q-327 item 5 ruled B (the Oasis Pit only) and item 4 ruled B (it works as a Resource in the chapters after it is dug up). How often a pit holds it is Claude's draft, Q-327 item 6.

- Old (v0.130 to v0.140): Starmetal was offered on every Mountain Leg beside Iron (biomes.csv Mountain "iron; starmetal") and at the Oasis Pit Landmark (Sunscorch Trail Leg 3) in every game. The Oasis Pit read "Starmetal still glitters at the bottom of the pit: a route through here offers it among its Resources when you complete it."
- New, item 5 (B): no Biome holds Starmetal. Mountain Legs offer Iron alone; the Resources tab's Starmetal row has no Biomes. Only the Oasis Pit Landmark holds it.
- New, item 6 (Claude's draft, A 0.5): a pit holds it in half the games (V.LANDMARK_FX the-oasis-pit resourceChance 0.5). The roll comes from the game's seed and the Leg alone, on its own stream, so no other roll moves and a replay lands the same. When the pit holds it, completing the route offers it among the Oasis's own Resources (Gold, Spices); when it does not, the Leg track says "no Starmetal this game". The Oasis Pit now reads "Starmetal lies only in the mucky earth at the bottom of an Oasis Pit, and not in every one: when this pit holds it, completing the route offers it among its Resources." The Route card's Resources line adds "Starmetal (at the Oasis Pit, not every game)".
- Old, item 4 (A, v0.130): in the Human Kingdoms campaign the carried Starmetal was story cargo only: shown on the rail and in the Resources popup, never fed to the engine.
- New, item 4 (B): the carried Starmetal works like any held Resource in every chapter that carries it (chapter 5 on the current chapters: chapter 4 finds it and chapter 6 takes it): Army units +10% Attack, and Arm the Ranks once a chapter. It still shows as the story's cargo first in the popup, with its passive, active and active state under the story line, and no chapter offers it on a route. Chapter 8 hands it back at the end as before. The campaign shots and chained sims feed it (V.chapterFeed, also used by tools/campaign-sims.js).
- Lore (from Jacob, Dec 15 2026, 7:19 to 7:20 PM Vancouver: "Curseglass is a relic from the time of the Vorthyr before they were genocided by the Humans" and "it's a common relic, as it was used by the Vorthyr for many different purposes. but its main purpose was as a ritualistic blade"): Curseglass's Resource notes and Lore Glossary entry now call it a Vorthyr relic from before the Humans slaughtered them, the commonest of their relics, worked for many purposes but above all as a ritualistic blade. Old glossary text: "Glass the Blight left in the Blighted Waste; a rare Resource of the Cursed Lands roads." Its numbers and Biomes are unchanged. Starmetal's and the Oasis Pit's glossary rows add that it lies in the mucky earth at the bottom of Oasis Pits, and not in every one.
- Not built on: Jacob's note that Oasis Pits are not permanent and shift like the desert waits for his write-up; no game text mentions it.
- The story line story.starmetal ("Dug from the bottom of the Oasis Pit. It rides in the wagons: not for sale and not for spending.") is Jacob's Scenes Sheet text and is unchanged, though the Starmetal now has a usable active in the campaign.

### Sims

- Versus pick stats (150 games eco v eco, the default 1v1 config, mixed Leaders), main v0.138 then this branch: Resources held per seat 0.13 both, Gold earned 139.40 to 139.47, end turn 11.0 both, seats completing the route 39 of 300 both. Their picks: Starmetal 4 to 0 (Gold 12 to 16; Sunscorch Trail games only, and only when the pit holds it).
- The campaign played in order (tools/campaign-sims.js --chain, 40 runs, eco bot), main v0.138 then this branch: chapters 1 to 6 first try 40/40 both (chapter 5 now plays with the Starmetal working); chapter 7 37/40 to 36/40 (band 70 to 95%); chapter 8 32/40 to 31/40 (band 40 to 80%). Every band holds.
- Files: merchant-starmetal-pits in the project files (shots, pit-shots.js).

### Build

- rules.js: the Oasis Pit's text and resourceChance 0.5.
- engine.js: landmarkHolds (the seeded per-game roll) in legResources; landmarkMissing(s, i) names the Resource a Landmark lacks this game, for the Leg track.
- campaign.js: V.chapterFeed(held), every held Resource that has rules, the story Starmetal included; ui21.js startLevel and tools/campaign-sims.js use it.
- ui21.js: the Resources popup shows the story Starmetal's passive, active and state when it is live; the Route card and the Leg track show the Oasis Pit's chance.
- data: biomes.csv Mountain iron; resources.csv Starmetal (no Biomes, Source, Notes) and Curseglass Notes; glossary.csv Starmetal, Curseglass and the Oasis Pit. Workbook Resources B13:G13 and G12, Biomes F6 and the Lore Glossary Sheet rows 70, 71 and 112 written Dec 16 2026.
- Tests: tests/v21.js (Mountain, Kharad and Wild Roads never offer Starmetal; the pit holds it in 120 to 180 of 300 seeds, the same on a replay; the Leg track and Route card lines; chapter 5 starts with it fed, chapter 6 without), tests/campaign.js (the story check flags only Starmetal held above what the seat carried in).
