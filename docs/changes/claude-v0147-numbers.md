Version: none

## The v0.147 difficulty ladder numbers in the changelog and the rules comment, and a 40 minute CI job cap (Dec 16 2026)

PR #266 merged while its last commit was on its way, so the v0.147 changelog entry and the V.DIFFICULTIES comment went in with the sizing left blank (placeholder words where the numbers go). The numbers, from tools/ffa-sims.js at 5-seat tables of 100: a banking player finishes in the top half 82% against Easy (1st 48%), 68% against Normal (1st 28%) and 61% against Hard (1st 23%); a spending player 78%, 73% and 62% (1st 37%, 24%, 18%); Easy at 2 less Base Income would give 91% and 94%. The CI job cap goes from 30 to 40 minutes: with the AI seats reading the fight ahead the browser checks take about 15 minutes and the engine checks 7 in two lanes, so 30 had no room left (the first run of #266 was cut off at 30).
