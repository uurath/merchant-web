Version: none

## Styles and code that nothing used are gone (Dec 30 2026)

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing looks or plays differently.

- 64 style rules for parts of old screens that no page draws any more, in src/style.css and src/v21/style21.css, with three animations only they used.
- About 180 settings that a later rule for the same thing always replaced. The later rule is now the only place to change it.
- Helpers nobody called: the Biome strip, the resource chips and the resource cap on the menus, a filter button in the deck builder, and names passed between the screen files that the other side never read.
- The Hermit's forewarning (chapter rules shown early) was written twice, for the briefing and for the Road. Both now read the one in ui-road.js.
