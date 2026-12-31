Version: 0.189

## v0.189 The Firebomb Guild (was Tinkers' Consortium; Dec 30 2026)

From Jacob, Dec 30 2026, 7:15 PM Kelowna (Dec 31, 03:15 UTC): asked whether to keep or rename Tinkers' Consortium, Claude's draft name for the second Orcs & Goblins Guild, he answered "The Firebomb Guild". The name and the id change. No rule, card number, Leader or perk does.

**Old to new**
- The Guild: Tinkers' Consortium becomes Firebomb Guild, "the Firebomb Guild" in a sentence, as with every other Guild (docs/NAMING.md says so now).
- Where it shows: Rockbomb the Mad, Goblin Sapper and Goblin Pyromancer carry it as their Guild; the Heraldry and emblem popups, the Collection's Guild filter and search, and the glossary rows of the Guild, the Warclans and Rockbomb name it.
- The id: tinkers-consortium becomes firebomb-guild, and with it emblem-firebomb-guild, heraldry-orc-goblin-warclans-firebomb-guild, their cut-outs and the Exchange crest's row in art/exchange/crests.json.
- The perk, unchanged: "Your first Technology card each turn costs 1 less Gold."

**Saves.** No save or deck stores a Guild. An old Guild, emblem or Heraldry id would still load as the new one (V.ID_RENAMES).

**Art.** The emblem is still a gold cog on blue, pixel for pixel (SEED_IDS). Whether a cog suits the new name is Sarah's call.

**Kept.** Goblin Pyromancer's ability is also called Firebomb and keeps its name. The Guild's lore line, Claude's draft about Goblins who rebuild what the Dwarves threw away, stands.

**Checked.** A Versus game and a deck made by v0.187 with Rockbomb the Mad load in this build, state for state. Balance check (`node tools/balance-check.js`, against v0.187): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7; every game came out the same, as it should.

The workbook (Guilds, Leaders, Cards), the Luminara Lore Glossary, the Factions and Loyalty Chart and the Rules Doc carry the same name.
