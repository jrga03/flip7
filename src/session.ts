export const NUMBER_CARDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const MODIFIERS = ["+2", "+4", "+6", "+8", "+10", "x2"] as const;

export type Modifier = (typeof MODIFIERS)[number];

export type Hand = {
  numbers: number[];
  modifiers: Modifier[];
  bust: boolean;
};

const FLIP_7_CARD_COUNT = 7;
export const FLIP_7_BONUS = 15;

export const isFlip7 = (hand: Hand) => hand.numbers.length === FLIP_7_CARD_COUNT;

export const EMPTY_HAND: Hand = { numbers: [], modifiers: [], bust: false };

type Card = number | Modifier;

const toggle = <Item>(items: Item[], item: Item) =>
  items.includes(item) ? items.filter((held) => held !== item) : [...items, item];

export const canPickCard = (hand: Hand, card: Card) =>
  typeof card !== "number" || hand.numbers.includes(card) || !isFlip7(hand);

export function pickCard(hand: Hand, card: Card): Hand {
  if (!canPickCard(hand, card)) return hand;
  return typeof card === "number"
    ? { ...hand, bust: false, numbers: toggle(hand.numbers, card) }
    : { ...hand, bust: false, modifiers: toggle(hand.modifiers, card) };
}

export const toggleBust = (hand: Hand): Hand => ({ ...EMPTY_HAND, bust: !hand.bust });

export function roundScore(hand: Hand): number {
  if (hand.bust) return 0;
  const numberSum = hand.numbers.reduce((sum, card) => sum + card, 0);
  const doubled = hand.modifiers.includes("x2") ? numberSum * 2 : numberSum;
  const bonus = hand.modifiers
    .filter((modifier) => modifier !== "x2")
    .reduce((sum, modifier) => sum + Number(modifier), 0);
  const flip7 = isFlip7(hand) ? FLIP_7_BONUS : 0;
  return doubled + bonus + flip7;
}

export const roundScoreLabel = (hand: Hand) => (hand.bust ? "Bust" : String(roundScore(hand)));

export type Session = {
  players: string[];
  rounds: (Hand | null)[][];
  ended: boolean;
};

const WINNING_TOTAL = 200;

export const currentRound = (session: Session) => session.rounds[session.rounds.length - 1];

const emptyRound = (players: string[]) => players.map(() => null);

export function canAddPlayer(players: string[], name: string): boolean {
  const trimmed = name.trim().toLowerCase();
  return trimmed !== "" && players.every((player) => player.trim().toLowerCase() !== trimmed);
}

const isPlayerList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length >= 2 &&
  value.every(
    (name, index) =>
      typeof name === "string" && name === name.trim() && canAddPlayer(value.slice(0, index), name)
  );

export function newSession(players: string[]): Session {
  const names = players.map((name) => name.trim());
  if (!isPlayerList(names))
    throw new Error("A Session needs 2 or more Players with different names");
  return { players: names, rounds: [emptyRound(names)], ended: false };
}

export function saveHand(session: Session, playerIndex: number, hand: Hand): Session {
  if (session.ended) throw new Error("An ended Session cannot change");
  if (!isValidHand(hand))
    throw new Error("A Hand holds at least one card or is a Bust with no cards");
  const round = currentRound(session).map((saved, player) =>
    player === playerIndex ? hand : saved
  );
  return { ...session, rounds: [...session.rounds.slice(0, -1), round] };
}

export function totals(session: Session): number[] {
  return session.players.map((_, player) =>
    session.rounds.reduce((sum, round) => {
      const hand = round[player];
      return hand ? sum + roundScore(hand) : sum;
    }, 0)
  );
}

export function winners(session: Session): string[] {
  const playerTotals = totals(session);
  return session.players.filter((_, player) => playerTotals[player] >= WINNING_TOTAL);
}

export function standings(session: Session) {
  const playerTotals = totals(session);
  return session.players
    .map((name, player) => ({ name, total: playerTotals[player] }))
    .sort((a, b) => b.total - a.total);
}

export function canFinishRound(session: Session): boolean {
  return !session.ended && currentRound(session).every((hand) => hand !== null);
}

export function finishRound(session: Session): Session {
  if (!canFinishRound(session)) throw new Error("Every Player needs a Hand to finish the Round");
  if (winners(session).length > 0) return { ...session, ended: true };
  return { ...session, rounds: [...session.rounds, emptyRound(session.players)] };
}

export function canUndoFinishRound(session: Session): boolean {
  if (session.ended) return true;
  return session.rounds.length > 1 && currentRound(session).every((hand) => hand === null);
}

export function undoFinishRound(session: Session): Session {
  if (!canUndoFinishRound(session)) throw new Error("No finished Round to undo");
  if (session.ended) return { ...session, ended: false };
  return { ...session, rounds: session.rounds.slice(0, -1) };
}

export const unscoredPlayerCount = (session: Session) =>
  currentRound(session).filter((hand) => hand === null).length;

export function nextUnscoredPlayer(session: Session, savedPlayerIndex: number): number | null {
  const round = currentRound(session);
  for (let step = 1; step <= round.length; step++) {
    const player = (savedPlayerIndex + step) % round.length;
    if (round[player] === null) return player;
  }
  return null;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUniqueArray = (value: unknown, isItem: (item: unknown) => boolean): value is unknown[] =>
  Array.isArray(value) && value.every(isItem) && new Set(value).size === value.length;

const isNumberCard = (card: unknown) => NUMBER_CARDS.some((known) => known === card);

const isModifier = (modifier: unknown) => MODIFIERS.some((known) => known === modifier);

export const isValidHand = (value: unknown): value is Hand =>
  isObject(value) &&
  isUniqueArray(value.numbers, isNumberCard) &&
  value.numbers.length <= FLIP_7_CARD_COUNT &&
  isUniqueArray(value.modifiers, isModifier) &&
  typeof value.bust === "boolean" &&
  value.bust === (value.numbers.length + value.modifiers.length === 0);

export function parseSession(value: unknown): Session | null {
  if (!isObject(value)) return null;
  const { players, rounds, ended } = value;
  if (!isPlayerList(players)) return null;
  if (typeof ended !== "boolean") return null;
  if (!Array.isArray(rounds) || rounds.length === 0) return null;
  const roundsAreValid = rounds.every(
    (round, index) =>
      Array.isArray(round) &&
      round.length === players.length &&
      round.every((hand) => (hand === null && index === rounds.length - 1) || isValidHand(hand))
  );
  if (!roundsAreValid) return null;
  const session: Session = { players, rounds, ended };
  const endedWithWinner =
    currentRound(session).every((hand) => hand !== null) && winners(session).length > 0;
  return ended && !endedWithWinner ? null : session;
}
