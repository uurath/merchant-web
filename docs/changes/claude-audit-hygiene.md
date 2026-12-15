Version: none

## Hygiene from the Dec 15 audit (Dec 15 2026, no rule change)

From Jacob, Dec 15 2026 ("go ahead and fix the big ones"), the audit's easy wins 3, 4, 5 and 10, code and docs only; the game plays the same.

- style21.css: two orphan declarations whose selector line had been lost (the retired route wheel's pointer, and a gold label under the old campaign map) made CSS error recovery swallow the rule after each, so `.routesc .box` (the Road card's scroll box) and `.net21` were silently dropped. Both orphans are gone and the Road card box rule applies again. Rules for classes nothing renders any more are removed: the old TCS tug bar (`.tug21`, `.tbar`), the v0.32 campaign map (`.levels21`, `.maphead`, `.maplist`, `.mapnote`, `.maprow`, `.net21`), the old rival-panel groups (`.glbl`, `.rgrp`, `.rglbl`), the folded menu (`.more21`, `.menugrid21`), the test-suite tools (`.dbg21`), `.uplines`, `.devbtn21` and the `:not(.nofr)` guard. `.wheel` stays: rules.js still names the Wheel effect. src/style.css stays loaded: it is the base layer (`body`, `.btn`, `.card`, `.chip`, `.zoom`) that style21.css builds on, not a dead theme.
- Player-facing text: the card zoom's preview note no longer carries dev history; the default chapter-won line is "The chapter is won." instead of the retired Bandit King line; the console's `newgame` help describes the current modes.
- The verdict fallback in ui21.js now matches `V.VERDICT` (1.25 and 0.8; the fallback said 1.5 and 0.67), and the rules.js, docs/DESIGN.md and style21.css comments that repeated the old numbers are fixed. battle.js's Light-damage comment now says what v0.50 (Q-182 C) does.
- Comment fragments mended: rules.js (the Bounty Shot comment back on Dorran Halfpenny's line, a stray bracket on V.LEADER_INCOME), engine.js (the Caravan boon comment), bot.js (the Scry comment), save.js (Holy became Light), ui-loading.js (the bar fills in 3.5 s, not about 2 s).
- Dead code: the `resinfo` action, its `fromMap` branch and the empty `myResources` stub (the retired hub map's Resource list) are gone; pixelart.js drops the Undead, Castle, Castle Tier and Magical Item placeholder entries.
- README.md opens on the current game (main menu, Campaign and Versus) and names the schools as Fire, Frost, Umbral, Light, Nature and Arcane.
- New CLAUDE.md in the repo root: the standing build rules every thread used to re-learn from project memory (audit easy win 8 / question 5 A).

Not in this PR, on purpose: sound (Jacob is making the sounds himself), the Rules Doc text fixes (done in the doc directly on Dec 15 2026: the Light damage line under Armor now matches v0.50, and six stale sentences were updated), the audio settings, the Backlog rows.
