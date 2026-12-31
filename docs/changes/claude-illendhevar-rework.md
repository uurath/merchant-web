Version: 0.196

## v0.196 Illendhevar's enchanted blade, a ranged Elven Warden and Sword Captain Strongoak (Dec 30 2026, Q-366)

From Jacob, Dec 30 2026: "Forest King Illendhevar gets additional health and armor. Also his sword Retainer Lumidia the Culling no longer has health or an ability, instead it gains a passive that heals Illendhevar for half of the damage it deals and dies when Illendhevar dies. It also mirrors Illendhevars attacks, including his ability and always attacks the same target as Illendhevar." And: "the Elven Warden shows a ranged weapon yet it's a melee unit. But I actually like the idea of a militia that is a ranged unit. ... the Elven frontline is a bit weak so let's change Illendhevars other Retainer to a strong Tank Elven Swordsman, maybe something like Sword Captain Strong oak, idk." On whether Lumidia hits for his Attack or for its own: "Your pick". Jacob then chose "your pick for all" (Dec 30 2026): the Retainer is Sword Captain Strongoak, Lumidia doesn't count as a survivor and the Elven Warden counts as Ranged. The numbers, the card texts and Strongoak's ability are Claude's draft.

**Cards, old and new**
- Forest King Illendhevar. Was: 78 Health, Armor 9, Passive "Lumidia, the Culling, his enchanted blade, fights beside him as a second Retainer." Now: 88 Health, Armor 12, Passive "Lumidia, the Culling, his enchanted blade, mirrors his attacks and heals him." Attack 22, Magic Resist 9, 1.3 s and Whirling Blade stay.
- Lumidia, the Culling. Was: 6 Attack, 24 Health, Armor 3, Magic Resist 8, 0.75 s, Focus 60, Passive "Retainer. Gain Enrage if your Leader dies.", Ability "Culling Edge: Forest King Illendhevar's next attack deals double damage." Now: 12 Attack and nothing else. Passive "Retainer. Heals Forest King Illendhevar for half the damage it deals. Dies when he dies." Combat "Strikes whenever he strikes, at the same enemy, and copies Whirling Blade."
- Elven Warden. Was: 4 Attack, 26 Health, melee, front row. Now: 5 Attack, 24 Health, a bow that reaches 3 hexes, starting in the second row. Cost, Armor, Magic Resist, 0.95 s, no Upkeep and the Max Stack heal stay, and so do its ways in and out: a full Stack of City Elves still forms one, and a full Stack still promotes to the Glade Bulwark.
- Kingsblade (8 Attack, 32 Health, Armor 1, Assassin, Shadowstep). Retired.
- Sword Captain Strongoak, new, his second Retainer: a Tank with 8 Attack, 60 Health, Armor 10, Magic Resist 6, 1.3 s, Focus 50. Passive "Retainer. Gain Enrage if your Leader dies." Ability "Stand Like Oak: Taunt, every adjacent enemy must attack him for 2.5 s."

**How the blade plays**
- It has no Health and takes no hex. Nothing can target, hit, heal, move or curse it, and nobody places it: it goes where he stands.
- Each time he attacks it strikes the same enemy with its own Attack. His Critical Strikes are its Critical Strikes, and a slower or faster King makes a slower or faster blade.
- When he casts Whirling Blade it casts it too: 12 more damage to every enemy next to him.
- He heals for half of what gets through Armor and Magic Resist, in place of the 10% a Leader gets from any other Retainer. Overtime, Foul Water, Wither and whatever else cuts a heal cut this one.
- What raises the Attack of every unit or every Retainer before a fight raises the blade's too.
- It is not a survivor (Jacob, Q-366 3 A), so a win with him deals the damage of one unit less to the rival's Trading Post. The Retainer limit, Total Combat Strength and the damage meter count it.

**Readings**
- "Dies when Illendhevar dies" ends the Enrage that every other Retainer has.
- The Elven Warden stays Militia, so Eldewyhen's Grove still feeds it, and it now counts as Ranged where a rule or a filter asks (Jacob, Q-366 4 A): Canopy Volley (one free attack when a player fight starts), the Steppe and Ashlands lines, and the Ranged filter in the deck builder. The rule is general: a card with a reach of its own of 3 hexes or more is Ranged.
- Taunt has pulled one enemy, the target, on every card until now. Stand Like Oak pulls every enemy next to him, and Leaders can't be taunted, as before.

**On screen.** Lumidia floats at Illendhevar's shoulder, moves with him and has no Health bar; its card shows Attack alone. Its hits and its copy of Whirling Blade are in the fight's log and on the damage meter under its own name. The Elven Warden's battle figure holds the bow its portrait always had.

**Numbers**
- One on one against the 13 other Standard decks, 780 games in each frame (noise about 3.5 points): Forest King Illendhevar wins 55% with the eco bots and 55% with the boss bots, before 41% and 38% on v0.193.
- Eldewyhen, whose deck holds 9 Wardens: 48% and 50%, before 54% and 53%. Both swings are meant. The bow alone, with the Warden's old 4 Attack and 26 Health, gave 48% and 49%; with 4 and 20 she fell to 43%.
- Drafts tried for him: Lumidia at 14 Attack and the rest as built, 56% and 57%; Lumidia at 14, the King still at 78 Health and Armor 9 and the Warden at 4 and 26, 48% and 48%.
- Human Kingdoms chapter 7, 40 seeds: 98% won with the eco bot and 95% with the rush bot, before 95% and 95%.
- Human Kingdoms chapter 8 is harder for the bots, since its two lent Wardens no longer stand in the front row. Played alone, 200 seeds: 41% with the eco bot and 38% with the rush bot, before 49% and 47%. As the end of the whole campaign, 60 runs: 42 of 60 won at the first try, before 48 of 60, and no run got stuck.
- The pull request's balance check, King Dom against Theratrix, came out the same in every game: eco 300 games, King Dom 50%, turn 16.0; eco against rush 200 games, 43%, turn 14.7.

**Decks.** No deck list changed. Illendhevar's Standard deck has 9 Elven Wardens, Eldewyhen's 9, Grove and Spear 10, Duskleaf Duelists 8 and Moonbow Volley 10. In the Human Kingdoms chapters 7 and 8 the two Wardens lent by the Elves shoot from the second row.

**Tests.** New card specs for Illendhevar's Passive, Lumidia's Passive and Combat, and Stand Like Oak; the Retainer checks in tests/v21.js now cover a blade that takes no hex (placement, targets, heals, survivors, strength, the figure on the board) and the Ranged reading of the Elven Warden.
