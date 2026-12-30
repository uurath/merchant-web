Version: none

## The game's page updates only after main passes its checks (Dec 30 2026)

From Jacob, Dec 22 2026 (audit ruling 8 C, before 1.0) and Dec 30 2026 ("Yes, build it now"): until now every merge went public at once, before main's own checks had run. Now a workflow of its own, "Publish the game" (.github/workflows/publish.yml), waits for the Tests run on main and puts the newest commit that passed on https://uurath.github.io/merchant-web/, about 7 minutes after a merge. A merge that fails its checks never reaches players; the page keeps the version before. Several merges close together are fine: main's checks now run for the newest of them and skip the ones in between, so the page does not wait for a queue, and each publish looks up the newest passing commit for itself (tools/publish.js). If GitHub Pages refuses the upload, an issue opens, as it does when main turns red.

It needs one setting: Settings, Pages, Build and deployment, Source: GitHub Actions. Until that is set, GitHub publishes main at every push as before and the new workflow does nothing.

The page now serves a folder of its own (dist/site from build.py): the game's page, scripts, data, art and audio, without the tests, the tools and the docs. Its code comes without the comments, which were 172 KB of what a player downloaded; the files in src keep them, and line numbers stay the same. The single-file builds are made the same way, so the browser checks play the code players get. A new browser check (tests/site-shots.js) opens the folder itself on a small web server: the menu, the card gallery, a Versus game and its return after a reload, and fails when a file is missing.
