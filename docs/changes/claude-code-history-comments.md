Version: none

## Code comments trimmed, their history moved to docs/code-history (Dec 14 2026, no rule change)

From Jacob, Dec 14 2026, answering the Human Kingdoms campaign review (item 14, "Yeah, this is important. Do this sooner than
later."): every thread reads the code to find its way, and the comments carried the whole story of each change, so the same history
cost tokens on every read.

- 777 comment blocks in 17 files of src/v21 rewritten to what the code does and why, with their version and Q tags kept; 2 empty
  ones deleted. Dates, times, who asked or ruled, quotes, draft status, old values and audit or batch labels are gone from the code.
  Comments went from 288,139 to 212,396 characters (campaign.js 33,994 to 18,946, rules.js 44,368 to 29,887, ui21.js 61,531 to
  46,738, engine.js 54,971 to 43,252); src/v21 from 1,377,513 to 1,299,253 bytes. A few stale facts were corrected on the way (the
  engine and battle headers no longer say rules v0.21; deck legality says 55 cards, not 50).
- docs/code-history/<file>.md keeps every comment as it stood at v0.128, headed by the code it sat on and its line then.
  docs/code-history/README.md says how to write a comment now.
- tools/comments.js: lists src/v21 comments that name a date, a time, who asked or ruled, or draft status. It runs inside
  `node tools/changes.js check` (the data checks), so CI fails on them; generated files are skipped. Its comment scanner was checked
  against a full JavaScript parser on every file in src/v21, tools and tests.
- No code changed: every rewritten file parses to the same program before and after (the parse trees match once positions are set
  aside), and the generated files (unit sprites, effect strips, map labels, tile maps, UI frames and icons) are untouched.
