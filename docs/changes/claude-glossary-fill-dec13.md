Version: none

## Glossary fill: every Leader, Hero and Trade Route has a lore row, plus small lore wording fixes (no bump, Dec 13 2026)

From Jacob, Dec 13 2026 ("lore, text, and project audit please"), the follow-up the audit held until PR #204 merged. Data and
one data check only: no rule, card number, id or behaviour changes. Old text is in each line, so nothing changed silently.

- data/v21/glossary.csv (the Luminara Lore Glossary Sheet), 42 new rows. Every name lives in the glossary, and these had none:
  - 11 Leaders after Captain Odile Varrow: King Dom, Priestess Kari, Eldewyhen, Forest King Illendhevar, Goldraham, Gorblash of
    the Mountain, Rockbomb the Mad, Symbrollic the Strong, Corvin Blackpurse, Skreellem de Booma, Merchant King Farhollow.
  - 9 Heroes: Morvane the Pale Pact, Aldruin the Sword Master, Wrenna the Moonbow, Brannoc Stonevow, Hargra Ashtusk, Ilsabeth
    Greymourn, Dorran Halfpenny, Betty "The Toll" Tolliver and Silas "Two-Penny" Graves (both Drafting, as their cards).
  - Two named cards: Lumidia, the Culling (Illendhevar's Retainer, id lumidia-of-the-culling) and Swamp Hag Srah.
  - 20 Trade Routes after Fortune's Road, each with the Route's Lore as its "In Merchant's day" line. Saltwind Crossing's Notes say
    the name is kept while Jacob decides (after the Saltcliff Isles rename).
  - Kind Character or Route, Era Age of Coin, Canon "Ruled by Jacob" where Jacob gave or approved the name and "Claude's draft"
    where the name is Claude's (Corvin Blackpurse, Morvane, Wrenna, Brannoc, Hargra, Dorran, the ten v0.21 Routes). The character
    lines are Claude's words on each card and its campaign lines; nothing in them is new canon.
- Glossary wording: Order of Glory "its human remnant" -> "its Human remnant"; Orc & Goblin Warclans "Heirs of the Horde, come
  down from the Ashfang Peaks" -> "Heirs of the warbands that massed in the Ashfang Peaks in Paladin's day, come down" (Merchant
  keeps the word Horde out of its text, glossary row The Horde); Blightborne Bandits "Humans and Undead mainly" -> "Humans and
  Blightborne mainly" (the race is Blightborne since v0.102). Each with a Notes line.
- Trade Routes Lore (trade-routes.csv, workbook Trade Routes tab), race words capitalised as in the rest of the Lore: Silverleaf
  Road "elven road" -> "Elven road"; Amberdeep Pass "dwarf-cut" -> "Dwarf-cut" and "the dwarves" -> "the Dwarves"; Saffron Way
  "human trade road" -> "Human trade road"; Sunscorch Trail "dwarven caravan trail" -> "Dwarven caravan trail" (and its
  loading-screen line route.sunscorch-trail.lore in scenes.csv and the Scenes Sheet); Ashfang Trail "orc war road" -> "Orc war
  road". Cindertusk Climb "The Warclans, heirs of the old Horde, hold it;" -> "The Warclans hold it, as their warbands have since
  before the Curse;". Each with a Notes line.
- Regions (regions.csv, workbook Regions tab): the Ashfang Peaks Lore "The Horde massed here before the Curse; eight hundred years
  on its heirs," -> "Orc and Goblin warbands massed here before the Curse; eight hundred years on their heirs,".
- Guilds (guilds.csv, workbook Guilds tab): Order of the Crown Lore "The human remnant" -> "The Human remnant"; Sylvan Circle
  Passive (Noble Lineage) "you get no mulligan." -> "you get no Mulligan." (Mulligan is a game term; the perk plays the same).
- Test: tests/data.js "glossary: every Leader, Hero and live Trade Route has a row under its own id", so a new one needs its row in
  the same PR (it fails on main before this change with the 40 ids above).
- Workbook (Trade Routes, Guilds, Regions), the glossary Sheet and the Scenes Sheet carry the same edits.
