Version: none

## Lore and text audit: game terms on screen and in data (wording only, no bump, Dec 13 2026)

From Jacob, Dec 13 2026 ("lore, text, and project audit please"). Wording only: no rule, card number, id or behaviour changes.
Old text is in each line, so nothing changed silently.

- Rules screen numbers (src/v21/rules.js `V.NUMBERS` labels):
  - "Caravan rounds (neutral) before the Trading Post" drops "(neutral)" (Neutral round is a retired term).
  - Four labels say Monsters, not monsters ("Caravan rounds (turns 1 to 3): Monsters are...", "Excursions and the bosses: Monsters
    are...", "Turn 1 Monsters: share of...", "Turn 1 Monsters get enough Health...").
  - Boon is a game term: "Excursion win: Boons to pick from", "the economy Boon slot", "Caravan Boon at the end of turn 3: pick
    from as many Boons as...". Each was lowercase.
  - "Free-for-all: the bot brain..." now reads "Versus: the bot brain..." (Free-for-all is retired as a mode name since v0.98).
  - The Versus seats label loses the code name ", FFA_MAX_SEATS" in its brackets.
- Screens (src/v21/ui21.js, ui-menus.js):
  - "Pick a boon" heading: "Pick a Boon".
  - The Debt warning: "That debt would destroy your Trading Post" now says "That Debt".
  - TCS card notes: "Stack bonuses, boons and Field of Play buffs" and "before auras and boons" say Boons.
  - An armed Technology "then goes to your discard pile" now says "Discard Pile".
  - Rainy Day tile: an empty fund shows 0, not an em dash.
  - Collection tab "Effects & boons": "Effects & Boons".
- The Versus level's name (src/v21/campaign.js `V.FFA_LEVEL`) was "Free-for-all", now "Versus". The developer console's new
  game line says "New Versus game" (was "New free-for-all game").
- Data, with the workbook and the Merchant Scenes Sheet changed to match:
  - Night Raid Details: "your discard pile" now says "your Discard Pile" (Cards row 15, a Notes log line added).
  - Chapter 2 tutorial line hk-2.t6.in02: "you choose a boon" now says "a Boon".
  - Orc & Goblin Warclans Lore: "Heirs of the Horde that massed..." now reads "Heirs of the warbands that massed...". The glossary keeps
    the word Horde out of Merchant text. "the Northern Reaches" gains "(the Darkened Reaches today)", the region's name since the map
    redraw. A Notes log line was added (Factions row 6).
