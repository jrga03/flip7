import { describe, expect, it } from "vitest";
import {
  canAddPlayer,
  canFinishRound,
  canPickCard,
  EMPTY_HAND,
  canUndoFinishRound,
  finishRound,
  type Hand,
  isValidHand,
  type Modifier,
  newSession,
  nextUnscoredPlayer,
  parseSession,
  pickCard,
  roundScore,
  roundScoreLabel,
  saveHand,
  type Session,
  standings,
  toggleBust,
  totals,
  undoFinishRound,
  unscoredPlayerCount,
  winners,
} from "./session";

const hand = (numbers: number[], modifiers: Modifier[] = []): Hand => ({
  numbers,
  modifiers,
  bust: false,
});

describe("roundScore", () => {
  it.each<[string, Hand, number]>([
    ["{12,11,10,9} + x2", hand([12, 11, 10, 9], ["x2"]), 84],
    ["{12,10,8,5,3} + +10", hand([12, 10, 8, 5, 3], ["+10"]), 48],
    ["{0..6} is a Flip 7 with the 0 card", hand([0, 1, 2, 3, 4, 5, 6]), 36],
    ["{12,11,9,8,7} + x2 + +8", hand([12, 11, 9, 8, 7], ["x2", "+8"]), 102],
    ["{7,8} + x2 + +4 adds the modifier after x2", hand([7, 8], ["x2", "+4"]), 34],
    ["{1..7} + x2 adds +15 after x2", hand([1, 2, 3, 4, 5, 6, 7], ["x2"]), 71],
    ["+6 + +10 only", hand([], ["+6", "+10"]), 16],
    ["x2 only", hand([], ["x2"]), 0],
    ["Bust", { numbers: [12, 11], modifiers: ["+10"], bust: true }, 0],
  ])("%s = %i", (_, played, expected) => {
    expect(roundScore(played)).toBe(expected);
  });
});

// 63 x2 = 126, +10 +8 = 144, Flip 7 = 159
const BIG = hand([12, 11, 10, 9, 8, 7, 6], ["x2", "+10", "+8"]);
const FIVE = hand([5]);
const BUST: Hand = { numbers: [], modifiers: [], bust: true };

const session = (rounds: Session["rounds"], ended = false): Session => ({
  players: ["Ana", "Ben", "Cy"],
  rounds,
  ended,
});

describe("totals", () => {
  it("sums each Player's Round Scores, counting no Hand as 0", () => {
    expect(
      totals(
        session([
          [BIG, FIVE, BUST],
          [FIVE, null, null],
        ])
      )
    ).toEqual([164, 5, 0]);
  });
});

describe("standings", () => {
  it("ranks Totals high to low, and equal Totals keep table order", () => {
    expect(standings(session([[FIVE, BIG, FIVE]]))).toEqual([
      { name: "Ben", total: 159 },
      { name: "Ana", total: 5 },
      { name: "Cy", total: 5 },
    ]);
  });
});

describe("finishRound", () => {
  it("is refused while a Player has no Hand", () => {
    const playing = session([[BIG, null, FIVE]]);
    expect(canFinishRound(playing)).toBe(false);
    expect(() => finishRound(playing)).toThrow();
  });

  it("is refused on an ended Session", () => {
    expect(canFinishRound(session([[BIG, FIVE, FIVE]], true))).toBe(false);
  });

  it("starts a new empty Round when there is no Winner", () => {
    const finished = finishRound(session([[BIG, FIVE, BUST]]));
    expect(finished).toEqual(
      session([
        [BIG, FIVE, BUST],
        [null, null, null],
      ])
    );
    expect(winners(finished)).toEqual([]);
  });

  it("ends the Session with one Winner at 200 or more", () => {
    const finished = finishRound(
      session([
        [BIG, FIVE, FIVE],
        [BIG, FIVE, BUST],
      ])
    );
    expect(finished.ended).toBe(true);
    expect(finished.rounds).toHaveLength(2);
    expect(winners(finished)).toEqual(["Ana"]);
  });

  it("ends the Session with several Winners", () => {
    const finished = finishRound(
      session([
        [BIG, FIVE, BIG],
        [BIG, FIVE, BIG],
      ])
    );
    expect(finished.ended).toBe(true);
    expect(winners(finished)).toEqual(["Ana", "Cy"]);
  });
});

describe("undoFinishRound", () => {
  const firstRound = [BIG, FIVE, BUST];

  it("is not available in the first Round", () => {
    expect(canUndoFinishRound(session([[null, null, null]]))).toBe(false);
  });

  it("is not available while the current Round has a saved Hand", () => {
    expect(canUndoFinishRound(session([firstRound, [null, FIVE, null]]))).toBe(false);
  });

  it("during play, reopens the last finished Round and removes the empty current Round", () => {
    const playing = session([firstRound, [null, null, null]]);
    expect(canUndoFinishRound(playing)).toBe(true);
    expect(undoFinishRound(playing)).toEqual(session([firstRound]));
  });

  it("on an ended Session, reopens the last Round with its Hands kept", () => {
    const ended = session([firstRound, [BIG, FIVE, FIVE]], true);
    expect(canUndoFinishRound(ended)).toBe(true);
    expect(undoFinishRound(ended)).toEqual(session([firstRound, [BIG, FIVE, FIVE]]));
  });

  it("is refused when not available", () => {
    expect(() => undoFinishRound(session([[null, null, null]]))).toThrow();
  });
});

describe("nextUnscoredPlayer", () => {
  it("is the next Player in table order with no Hand", () => {
    expect(nextUnscoredPlayer(session([[FIVE, null, null]]), 0)).toBe(1);
  });

  it("skips Players who already have a Hand", () => {
    expect(nextUnscoredPlayer(session([[FIVE, FIVE, null]]), 0)).toBe(2);
  });

  it("wraps around to the start of the table", () => {
    expect(nextUnscoredPlayer(session([[null, FIVE, FIVE]]), 2)).toBe(0);
  });

  it("is null when every Player has a Hand", () => {
    expect(nextUnscoredPlayer(session([[FIVE, FIVE, FIVE]]), 1)).toBeNull();
  });
});

describe("parseSession", () => {
  const saved = session([
    [BIG, FIVE, BUST],
    [null, FIVE, null],
  ]);
  const withRounds = (rounds: unknown) => ({ ...saved, rounds });
  const withHand = (played: unknown) => withRounds([[played, FIVE, FIVE]]);

  it("returns a valid Session read back from JSON", () => {
    expect(parseSession(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["a string", "session"],
    ["an array", [saved]],
    ["no players", { rounds: saved.rounds, ended: false }],
    ["players that are not strings", { ...saved, players: ["Ana", 2] }],
    ["duplicate Player names, ignoring case", { ...saved, players: ["Ana", "ana", "Bo"] }],
    ["duplicate Player names, ignoring spaces", { ...saved, players: ["Ana", "ana ", "Bo"] }],
    ["an empty Player name", { ...saved, players: ["Ana", "", "Bo"] }],
    ["a Player name with only spaces", { ...saved, players: ["Ana", "  ", "Bo"] }],
    ["a Player name with spaces around it", { ...saved, players: ["Ana", " Bo", "Cy"] }],
    ["fewer than 2 Players", { ...saved, players: ["Ana"], rounds: [[FIVE]] }],
    ["ended that is not a boolean", { ...saved, ended: "no" }],
    ["rounds that is not an array", withRounds({})],
    ["no Rounds", withRounds([])],
    ["a Round with the wrong number of Players", withRounds([[FIVE, FIVE]])],
    [
      "a finished Round with a Player who has no Hand",
      withRounds([
        [FIVE, null, FIVE],
        [null, null, null],
      ]),
    ],
    ["a Hand that is not an object", withHand(5)],
    ["a number card above 12", withHand(hand([13]))],
    ["a number card that is not an integer", withHand(hand([1.5]))],
    ["a number card held twice", withHand(hand([4, 4]))],
    ["an unknown modifier", withHand({ numbers: [], modifiers: ["x3"], bust: false })],
    ["a modifier held twice", withHand(hand([], ["+2", "+2"]))],
    ["more than 7 number cards", withHand(hand([0, 1, 2, 3, 4, 5, 6, 7]))],
    ["an ended Session with a Player who has no Hand", { ...saved, ended: true }],
    ["an ended Session with no Winner", { ...withRounds([[FIVE, FIVE, FIVE]]), ended: true }],
    ["a Bust Hand that holds cards", withHand({ numbers: [5], modifiers: [], bust: true })],
    ["a Hand with no cards that is not a Bust", withHand(hand([]))],
    ["bust that is not a boolean", withHand({ numbers: [], modifiers: [], bust: "yes" })],
  ])("returns null for %s", (_, value) => {
    expect(parseSession(value)).toBeNull();
  });
});

describe("newSession", () => {
  it("starts with one empty Round for the Players in table order", () => {
    expect(newSession(["Ana", "Ben", "Cy"])).toEqual(session([[null, null, null]]));
  });

  it("trims Player names", () => {
    expect(newSession([" Ana", "Ben "]).players).toEqual(["Ana", "Ben"]);
  });

  it.each<[string, string[]]>([
    ["fewer than 2 Players", ["Ana"]],
    ["an empty Player name", ["Ana", "  "]],
    ["duplicate Player names, ignoring case", ["Ana", "ana"]],
    ["duplicate Player names, ignoring spaces", ["Ana", " Ana "]],
  ])("is refused with %s", (_, players) => {
    expect(() => newSession(players)).toThrow();
  });
});

describe("canAddPlayer", () => {
  it.each<[string, string, boolean]>([
    ["a new name", "Cy", true],
    ["a new name with spaces around it", " Cy ", true],
    ["an empty name", "   ", false],
    ["a name already taken, ignoring case", "ANA", false],
    ["a name already taken, ignoring spaces", " Ben ", false],
  ])("is %#: %s", (_, name, expected) => {
    expect(canAddPlayer(["Ana", "Ben"], name)).toBe(expected);
  });
});

describe("Hand editing", () => {
  it("picks and unpicks a number card", () => {
    const picked = pickCard(EMPTY_HAND, 5);
    expect(picked).toEqual(hand([5]));
    expect(pickCard(picked, 5)).toEqual(EMPTY_HAND);
  });

  it("picks and unpicks a Modifier", () => {
    const picked = pickCard(FIVE, "x2");
    expect(picked).toEqual(hand([5], ["x2"]));
    expect(pickCard(picked, "x2")).toEqual(FIVE);
  });

  it("ends a Bust when a card is picked", () => {
    expect(pickCard(BUST, 5)).toEqual(FIVE);
    expect(pickCard(BUST, "+2")).toEqual(hand([], ["+2"]));
  });

  it("refuses an 8th number card but allows a Modifier and unpicking", () => {
    const flip7 = hand([0, 1, 2, 3, 4, 5, 6]);
    expect(canPickCard(flip7, 7)).toBe(false);
    expect(pickCard(flip7, 7)).toBe(flip7);
    expect(canPickCard(flip7, 6)).toBe(true);
    expect(canPickCard(flip7, "+2")).toBe(true);
    expect(canPickCard(FIVE, 7)).toBe(true);
  });

  it("clears every card when Bust is picked, and empties the Hand when Bust is unpicked", () => {
    expect(toggleBust(BIG)).toEqual(BUST);
    expect(toggleBust(BUST)).toEqual(EMPTY_HAND);
  });
});

describe("isValidHand", () => {
  it.each<[string, Hand, boolean]>([
    ["a Hand with a card", FIVE, true],
    ["a Bust", BUST, true],
    ["a Hand with no cards", EMPTY_HAND, false],
    ["a Bust that holds cards", { ...FIVE, bust: true }, false],
    ["a Hand with 8 number cards", hand([0, 1, 2, 3, 4, 5, 6, 7]), false],
  ])("is %#: %s", (_, played, expected) => {
    expect(isValidHand(played)).toBe(expected);
  });
});

describe("saveHand", () => {
  it("stores the Hand in the current Round only", () => {
    const playing = session([
      [BIG, FIVE, BUST],
      [null, FIVE, null],
    ]);
    expect(saveHand(playing, 1, BIG)).toEqual(
      session([
        [BIG, FIVE, BUST],
        [null, BIG, null],
      ])
    );
    expect(playing.rounds[1][1]).toBe(FIVE);
  });

  it("is refused on an ended Session", () => {
    expect(() => saveHand(session([[BIG, FIVE, FIVE]], true), 1, BIG)).toThrow();
  });

  it("is refused for a Hand that breaks the Hand rules", () => {
    expect(() => saveHand(session([[null, null, null]]), 1, EMPTY_HAND)).toThrow();
  });
});

describe("unscoredPlayerCount", () => {
  it("counts the Players with no Hand in the current Round", () => {
    expect(
      unscoredPlayerCount(
        session([
          [BIG, FIVE, BUST],
          [null, FIVE, null],
        ])
      )
    ).toBe(2);
  });
});

describe("roundScoreLabel", () => {
  it.each<[string, Hand, string]>([
    ["a Bust", BUST, "Bust"],
    ["a scored Hand", FIVE, "5"],
    ["a Hand worth 0", hand([0]), "0"],
  ])("shows %s as %s", (_, played, expected) => {
    expect(roundScoreLabel(played)).toBe(expected);
  });
});
