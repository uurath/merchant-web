Version: none

## The browser checks run side by side (Dec 30 2026)

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing in the game changes, and no check is dropped.

- A Tests run took 35 to 36 minutes, 28 of them the three screen suites playing one after the other. Each suite now names its parts (tests/shot-parts.js: phone, small phone, desktop, and the blocks that open pages of their own), and a "screens" job in tests.yml plays the parts on eight machines at once, beside the engine checks. The bot games (tests/campaign.js, tests/bot.js) have a job of their own too.
- `PARTS=phone node tests/ffa-shots.js` plays one part on your own computer. With no PARTS a suite plays everything, as before. Each part prints how long it took.
- tests/changes.js fails if the job's list leaves out a part, plays one twice, or if a new screen suite has no parts listed. The alert for a red main waits for the screens job too.
- Screenshots are kept one download a part (screens-game-phone and so on); merchant-single-file keeps the build.
- A new push to a pull request stops the run of the commit before it. Runs on main are never stopped.
- README lists every test CI runs.
