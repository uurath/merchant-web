# Card text formula

Approved by Jacob, Dec 6 2026 (Types and Card Text Audit sheet, rows F1 to F7, "Text rows only"). Every card in the workbook
follows these rules; the card test suite and the screen rely on them.

1. Slots, in this order: Passive, On Play, Start of Turn, End Phase, Operation, Combat, On Death, then Ability (with its Focus
   in the Focus column), then Max Stack. The screen prints each label. A cell holds only the effect, never its own label.
2. Sentence shape: verb first, then amount and term, then target, then range or duration. One effect per sentence.
   Digits, never number words. Example: "Deal 10 Holy damage to the lowest-Health enemy within 3 hexes."
3. Ability shape: "Name: effect." The Focus cost lives in the Focus column, never in the text.
   Example: "Mending Prayer: heal the most wounded ally for 25 Health."
4. Game terms are capitalised: Gold, Health, Attack, Armor, Magic Resist, Focus, Upkeep, Stack, Max Stack, Trading Post,
   Field of Play, Leader, Retainer, Hero. Plain verbs stay lower case ("its first attack").
5. Keywords are one capitalised word or phrase on the card (Taunt, Charge, Volatile, Hidden, Enrage, Deflect, Sanctify Earth,
   Seal of Light). Their rules live once, in V.KEYWORDS in src/v21/rules.js (the glossary and the zoomed card's notes).
   Never "like every X".
6. Targets use one of these phrases: an ally, allies, your units, an enemy, enemies, the enemy Leader, the lowest-Health
   enemy, the most wounded ally.
7. Max Stack cell: the effect only ("5 more Attack.", "Form a Town Militia."). Never start any cell with "+": Sheets turns it
   into a formula.
8. Amounts always carry their unit: "25 Health", "2 Gold", "10 Holy damage".
9. One line a slot, about 120 characters at most. Rules that don't fit (ties, opening-hand choices, edge cases) go in the
   Cards tab's Details column, which only the zoomed card shows.

Stats by card type (from Jacob, Dec 6 2026, row F8): Army and Hero show Attack, Health, Armor, Magic Resist and Attack Speed;
Civilians and Structures show Gold and Upkeep only, never Health, and a Civilian always shows its Upkeep, even 0.
