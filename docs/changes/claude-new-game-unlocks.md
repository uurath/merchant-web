Version: 0.127

## v0.127 New Game starts a fresh run, and finishing a campaign unlocks the next (Dec 14 2026, Q-325)

From Jacob, Dec 14 2026: "new game and continue go to the same place. When you hit New Game after having played a bit it should start you back on the first chapter. What's granted by completing campaigns is access to the other campaigns. For example, in order to do the Bandit Kings you may have to finish Prince Thibaults campaign in full to unlock it. They could be unlocked via achievements so it's tied to a persons account ... when they go to make New Game they can start a FRESH run of any of the campaigns they've unlocked already." This also answers menu question 18 (what New Game and Continue open, open since Dec 10 2026) as B: New Game resets the campaign after a confirm. The unlock order beyond his example and every detail below are Claude's drafts under Q-325. One step: menus and the campaign save only; no game rule, card or number moves.

### The bug

- Old (v0.98): New Game opened the Campaigns screen (the chapter list) and Continue, with no game on the table, opened the same chapter list, so both buttons led to the same place and New Game never started a campaign over.
- New: New Game opens the New Game screen (#newgame); Continue resumes the game on the table, else the run you were on: its next chapter's briefing, or its chapter list once every chapter is won (to play one again).

### New Game

- The New Game screen shows the campaigns in story order (the same strip as the Campaigns screen, over the picked campaign's scene). An unlocked campaign's panel shows its first chapter and a Start button. With a run under way it also shows the run as Ledger rows (chapters won, reward picks, Resources held, and a game of it still in play) and the button reads Start over.
- Start over asks first, in the panel: "Start over clears this run. Your achievements stay, and so does every campaign they unlocked." Start over or Keep my run.
- A fresh run (V.campaignFresh) clears that campaign's chapter wins, the Leader's kept XP, the company it carried, the reward picks, the choices its chapters remembered (the Royal Coffers loan, the toll, the Starmetal) and the Resources it found, plus the autosave of a game of that campaign still in play, then opens the first chapter's briefing (the Human Kingdoms prologue, The Badlands Road). Other campaigns' runs, the lifetime totals and every achievement stay. The save notes which campaign Continue picks up (current) and how many fresh runs each campaign has had (runs).

### Campaigns that unlock

- A campaign can name the campaign whose finish opens it (campaign.js unlock). Open from the start: the Human Kingdoms and The Bandit King (the one-chapter King Dom level). The Blightborne Bandits open once the Human Kingdoms are finished; they still read Coming soon, since Jacob is writing them, and now also say what unlocks them.
- Finishing a campaign is an achievement: A Prince's Errand, "Win every chapter of the Human Kingdoms campaign in one run" (check campaign, Param human-kingdoms, glyph crown, Status Drafting), the 23rd achievement. The unlock reads that row in the achievements store, so it outlasts any fresh run and will move to an account when online play comes; a save that already shows every chapter won counts too, and earns the row as the build loads (as Q-315 item 6 does for chapters). This amends Q-315 item 2 (no rewards for 1.0) for campaign unlocks only, from Jacob's ask.
- A locked campaign shows Locked on its chip and panel, its chapters stay locked and no briefing offers Set out. The Collection's row for A Prince's Errand adds "Unlocks the Blightborne Bandits campaign." The last chapter's score card names what it unlocked ("Blightborne Bandits campaign unlocked. It is coming soon.").

### Build

campaign.js (unlock on V.CAMPAIGNS, V.campaignComplete, V.campaignDoneRow, V.campaignUnlocked, V.campaignUnlocks, V.campaignRun, V.continueCampaign, V.campaignFresh), achievements.js (the campaign check, the campaign's own row last under its heading, V.achievementText), achievements.csv (A Prince's Errand), ui-menus.js (the main menu targets, the New Game screen, locked campaigns), ui21.js (#newgame, freshStart, the current campaign on Set out, the score card line), ui-collection.js, style21.css; tests/v21.js v0.127 checks and the v0.115 counts (23 rows), tests/ui21-shots.js (the New Game screen on phone, small phone and desktop: empty save, the locked Bandits, a run under way, Keep my run, Start over). Open: Q-325.
