# Flip 7 scoring rules

Answers issue #2. Terms follow `GLOSSARY.md` (Session, Round, Player, Round Score, Bust, Total).

## Sources

- [R] Official rulebook, The Op (USAopoly), "Ruleset Edition 3.1", © 2025, hosted by distributor Asmodee: https://cdn.svc.asmodee.net/production-asmodeeca/uploads/2025/12/FLIP_7-RULES.pdf
- [F] Official FAQ, The Op Games: https://theop.games/pages/flip-7-faqs
- Product page (not readable by fetch, rate-limited): https://theop.games/products/flip-7

## Round Score formula

From [R] "Calculate scores as follows" and [F]:

1. Add the values of the Number cards.
2. If the Player has the x2 card, double that sum.
3. Add the +2/+4/+6/+8/+10 modifier cards.
4. If the Player flipped 7 unique Number cards, add 15.

`Round Score = (sum of Number cards) * (x2 ? 2 : 1) + (sum of +modifiers) + (Flip 7 ? 15 : 0)`, or 0 on a Bust.

## Answers

**Order of operations.** Yes. x2 doubles only the Number card sum, before the +modifiers. [R] x2 card: "First multiply the sum of your Number cards x2, then add the additional Modifier cards." [F]: "The X2 action card only multiplies the sum of your number cards - NOT the bonus 15 or modifier cards."

**Flip 7 bonus.** +15, added last, after x2 and modifiers, and never doubled. [R]: "Flip 7 unique Number cards ... score 15 bonus points"; step 4: "If you Flip 7 Number cards, score an additional 15 points." [F] as quoted above. Only Number cards count toward the 7 ([R]: "Action or Modifier cards do not count toward the seven card bonus"). The 0 card is a Number card and counts toward the 7 ([R]).

**Bust.** 0 points, modifiers included. [R]: "you bust and are out of the round, scoring nothing." Modifiers never cause a Bust ([R]: "You cannot bust on Modifier cards"). Related edge case: a Player who Stays (or is Frozen) with only +modifier cards and no Number cards still scores those modifiers; an x2 alone scores nothing ([R]: "you would still score those points, unless it's a x2 card").

**End of Session.** The Round finishes first; the winner is decided at the end of that Round. [R]: "At the end of the round when at least one player reaches 200 points, the player with the most points wins." A Round also ends immediately for everyone when any Player achieves Flip 7 ([R]).

**Tie at the top.** Not in the rulebook [R]. The FAQ [F] says: if, at the end of a Round, two or more Players are tied with scores over 200, "all players continue playing additional rounds until there is one winner." So the app should keep the Session going with another Round. UNCONFIRMED from primary text: whether "tied" means tied for highest Total only (the natural reading), and whether exactly 200 counts (the FAQ says "over 200", the end rule says "reaches 200"). Recommended reading: tie for highest Total with that Total >= 200 triggers another Round.

## Card list (94 cards, [R] "Contents: 94 cards")

Number cards (79), per [R]: "twelve 12's, eleven 11's, ten 10's... until you get to one 1; there is even one 0." So value N has N copies for N = 1..12, plus one 0.

Score modifier cards (6): +2, +4, +6, +8, +10, x2. UNCONFIRMED count from explicit text: [R] shows each modifier once in the contents graphic with no clear per-card count in the extracted text. One of each is derived: 94 total - 79 Number - 9 Action = 6 modifiers, matching the six modifier faces shown.

Action cards (9): Flip Three x3, Freeze x3, Second Chance x3 ([R] contents graphic, "x3" each). Action cards have no point value and do not affect the Round Score directly.

### Implication for per-card toggles

Every point card a Player can hold at Round end is at most one per value:
- Number cards: a duplicate Number is a Bust (or is discarded with Second Chance), so each value 0-12 is held at most once. On/off toggle works.
- Modifiers: only one copy of each exists in a single deck, so on/off toggle works.
- Caveat: [R] recommends a second deck for more than 18 players. With two decks a Player could hold two of the same modifier (e.g. two +10 or two x2). UNCONFIRMED how two x2 cards combine; the rules do not say. Out of scope unless two-deck play is supported.

## Not verified

- The Op Games product page and any other ruleset edition than 3.1.
- Flip 7: With a Vengeance (a separate game with different cards) is not covered.
