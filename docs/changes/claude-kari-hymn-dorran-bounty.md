Version: 0.199

## v0.199 Hymn of Light heals 5 and Bounty Shot pays 1 Gold (Dec 30 2026, Q-368)

From Jacob, Dec 30 2026, his pick on the decision card "Weaken Priestess Kari's heal and Dorran's Gold, then rebuild the Standard decks?": both fixes, then rebuild the decks. This is the first half; the rebuilt decks come as their own pull request. The two numbers are Claude's.

**Cards, old and new**
- Priestess Kari. Was: "Hymn of Light: heal every ally for 10 Health." Now: "Hymn of Light: heal every ally for 5 Health." Focus 40 stays.
- Dorran Halfpenny. Was: "Bounty Shot: 15 damage to the lowest-Health enemy. If it dies, gain 2 Gold after the fight." Now: "If it dies, gain 1 Gold after the fight", the same as Betty's Toll Due. The 15 damage, his Attack, Health and Upkeep stay.

**Why.** One Kari list (22 Civilians, a Town Militia line, Battle Mages, eight healers, Aldric and Dorran) wins 82% against the Standard decks. Part of that is the deck's shape, which any Leader can play and which the deck rebuild answers. The rest is these two:
- Against six other Leaders with decks of the same shape Kari still wins 73 to 79%. No single part of her kit explains it. The Hymn is the largest: at 5 Health she wins 70%.
- Dorran for Aldruin takes her Standard deck from 52% to 71%, and Dorran for Aldric is worth 13 to 20 points to King Dom and Prince Thibault. It is his Gold and his shot, not his Attack or Health.

**Numbers** (eco and boss bots together, before and after, the same seeds)
- That Kari list against six equally strong decks: 79% to 63% (168 games).
- That Kari list against the 13 other Standard decks: 82% to 71% (312 games).
- Kari's Standard deck: 52% to 45% (312 games). King Dom's: 43% to 39% (312). Prince Thibault's: 48% to 46% (310).
- One cut alone is not enough: with only Dorran's Gold cut the Kari list falls from 86% to 83% against the Standard decks (156 games, other seeds), with only the Hymn cut from 79% to 70% against equals (168 games).
- These six lines were measured on v0.193, before every unit attacked 15% slower; the shape of the result holds, the last point may move.
- The pull request's balance check on v0.198, King Dom against Theratrix: with the frozen guard decks every one of 300 games came out the same (King Dom 50%, turn 15.9); eco against rush, 200 games with the Test Decks, King Dom 48% to 40%, turn 14.5 to 14.7. It calls that a real swing, 17 more games to Theratrix. It is meant: Dorran is King Dom's second Hero, and the rebuilt decks, their own pull request, bring King Dom back to the middle.

**Decks.** No list changed here. Dorran is in King Dom's and Prince Thibault's Standard decks and in the King Dom starter deck Crown and Shield.

**Tests.** The specs for Hymn of Light and Bounty Shot and the two Bounty Shot checks in tests/v21.js read the new numbers. The check in tests/bot.js that a Hard rival's new formation fights better finds its sample now, the first 16 moves from seed 101 on, instead of nine listed tables: any card or deck change deals other games, and this one left it a move short (11 of 12).
