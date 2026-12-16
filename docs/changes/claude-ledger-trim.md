Version: none

## Ledger trim: no opening hand list, no Ahead line (screen only, no bump)

From Jacob, Dec 16 2026 ("there's too much info on the ledger. Remove the opening hand relay and the "ahead" warning"). The Start of Turn card (the Ledger page with Plan the turn) drops two rows; the Gold sheet, its running balance and Gold now above the button are unchanged, and the Ledger from the Gold tile is unchanged.
- The note row "Opening hand: <four cards>" (turn 2) and a Mulligan's "Mulligan: <new hand>" row are gone; the hand itself shows those cards. Other card notes stay (Start of Turn draw, Tithes, joiners, captives).
- The "Ahead: <Monsters> (TCS N)." line is gone; the rival strip above the board already names the Monsters ahead. Its boss-round tail ("Win this boss round to complete the route: choose a Resource ... and pick a Boon") went with it; Help's Resources line and the Route complete card still explain the route Resource.
- The unused .ahead styles are removed. tests/v21.js checks both stay out.
