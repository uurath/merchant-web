Version: none

## Campaign continuity wording fixes (Dec 13 2026, no rules change)

From the campaign continuity audit (thread "Fix campaign logic and continuity", Dec 13 2026, from Jacob's ask the same day: "Check for logic and continuity flaws in our campaign"). Six scene lines of the Human Kingdoms campaign said something the story contradicts. Words only, in data/v21/scenes.csv (the Merchant Scenes Sheet's Text now updated to match); no number, rule or staging changes, no version bump. The audit's design questions (the persistent warband, Wellsend's four swords, the Leader level between chapters, a continuity safeguard) are Q-322, open, nothing built; report: Claude Doc "Campaign continuity audit and the persistent warband".

- hk-2.brief (chapter 2 briefing): chapter 1 already made camp at the desert's edge. Old: "Hold your first camp through the nights on the steppe, then find the Hermit." New: "Hold camp through the nights on the steppe, then find the Hermit."
- hk-8.chamber.in05 (Thibault to Odile): the campaign runs weeks, not a year (chapters 2 and 3 count nights and mornings). Old: "You took my pay for a year, Odile." New: "You took my pay since Wellsend, Odile."
- hk-7.t1.in08 (the rider from Gloriandum): the Royal Coffers loan can be taken anywhere from chapter 3 to 6, not only in the sands. Old: "... The Royal Coffers paid your swords in the sands, and they send more." New: "... The Royal Coffers paid your swords on the road, and they send more."
- hk-6.hopeless.out13 (Illendhevar), hk-8.end02 (chapter 8 end card) and hk-8.won (score card): "since the days of Gloriandum" read as if Gloriandum were gone, but it is Thibault's living capital. Now "since Gloriandum's glory", the Paladin canon wording in the Lore Glossary's Starmetal row. Old: "Starmetal. No blade of it has been forged since the days of Gloriandum." New: "Starmetal. No blade of it has been forged since Gloriandum's glory." The two chapter 8 lines change the same three words.

Checks: node tests/scenes.js, node tests/campaign.js, node tests/v21.js.
