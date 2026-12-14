Version: 0.128

## v0.128 The Bandit King campaign retired (Dec 14 2026)

From Jacob, Dec 14 2026 (8:00 PM Vancouver, Dec 13), answering whether The Bandit King should wait for the Blightborne Bandits: "retire that campaign for now; we might use it for a different purpose in the future". One step: menus only; no card, number or combat rule moves.

- Old (v0.127): The Bandit King, the one-chapter King Dom level (level-1), was a side campaign on the Campaigns and New Game screens, open from the start and outside the unlock chain.
- New: The Bandit King is retired (campaign.js retired: true). No menu offers it: it is gone from the Campaigns and New Game strips, Continue never picks up a run in it, and a typed link to it lands on the Human Kingdoms. Its level, its words and its code stay as they were for a later use, the developer console's newgame still starts it, and ?unlock in the address (or the console's unlock) shows it again for testing. A win on it in an older save stays in the lifetime totals.
- The campaign strip on the Campaigns and New Game screens now takes as many columns as campaigns shown, so the Human Kingdoms and the Blightborne Bandits share its width (it was three fixed columns).
- The unlock chain is unchanged: the Human Kingdoms are open from the start and the Blightborne Bandits open once they are finished; a retired campaign is outside the chain.

Build: campaign.js (retired on The Bandit King, V.campaignShown, V.campaignsOpen and V.campaignsSoon leave a retired campaign out), ui-menus.js (shown: the strip, opened, a typed link), ui21.js (Start and the replay question refuse a retired campaign), style21.css (the strip's columns), console.js (unlock shows retired campaigns too) and docs/CONSOLE.md; tests/v21.js v0.128 checks, tests/ui21-shots.js (the Level 1 walk runs with ?unlock; a typed link to The Bandit King lands on the Human Kingdoms; the strip has two campaigns).
