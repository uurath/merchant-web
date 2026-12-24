Version: none

## The Road into chapter 6 no longer gives Odile away (Dec 24 2026)

Found in the Dec 24 2026 playtest of the campaign. The coordinator (Claude) asked for this fix; Jacob has not ruled on it, so the merge is his call.

- Old: the company on the Road screen into chapter 6 left Captain Odile Varrow out, before the scene where she goes.
- New: she is on the list with the rest, and her Upkeep is in its total. Chapter 6 still starts without her, and what she takes still
  shows where it did: in the dawn scene and on the Ledger. The Purse on the Road already worked this way.
- Every other chapter's Road is the same as before: chapter 6 is the only marching chapter whose story cuts someone.
- No line, rule, card or number changes. Old saves need nothing.

Code: campaign.js `V.chapterCompany(db, camp, levelId, before)`: `before` skips the level's cut, as it does in `V.chapterPurse`; ui-road.js
passes it. The engine, the record and the sims call it without `before`. docs/CHAPTERS.md says so at Cut Drop.

Tests: tests/v21.js: the Road into chapter 6 names her and counts her pay, the chapter starts without her, and chapter 5's Trebuchets, left
on the pit wall on purpose, stay off the Road.
