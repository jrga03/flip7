import { useEffect, useRef, useState } from "react";
import {
  FLIP_7_BONUS,
  type Hand,
  isFlip7,
  MODIFIERS,
  NUMBER_CARDS,
  roundScoreLabel,
} from "./session";

const EMPTY_HAND: Hand = { numbers: [], modifiers: [], bust: false };

const toggle = <Card,>(cards: Card[], card: Card) =>
  cards.includes(card) ? cards.filter((held) => held !== card) : [...cards, card];

export function CardPicker({
  playerName,
  savedHand,
  onSave,
  onCancel,
}: {
  playerName: string;
  savedHand: Hand | null;
  onSave: (hand: Hand) => void;
  onCancel: () => void;
}) {
  const [hand, setHand] = useState(savedHand ?? EMPTY_HAND);
  const isFull = isFlip7(hand);
  const canSave = hand.bust || hand.numbers.length > 0 || hand.modifiers.length > 0;
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  return (
    // A backdrop click is a pointer shortcut for Cancel; keyboard users have Escape and Cancel.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby="picker-title"
      onClose={onCancel}
      onClick={(event) => event.target === dialogRef.current && onCancel()}
    >
      <div className="sheet-body">
        <header className="row spread">
          <h2 id="picker-title">{playerName}</h2>
          <button onClick={onCancel}>Cancel</button>
        </header>
        <div className="preview" aria-live="polite">
          <span className="preview-score">{roundScoreLabel(hand)}</span>
          {isFull && <span className="badge">Flip 7 +{FLIP_7_BONUS}</span>}
        </div>
        <div className="number-grid">
          {NUMBER_CARDS.map((card) => {
            const isHeld = hand.numbers.includes(card);
            return (
              <button
                key={card}
                className="card"
                aria-pressed={isHeld}
                disabled={isFull && !isHeld}
                onClick={() =>
                  setHand({ ...hand, bust: false, numbers: toggle(hand.numbers, card) })
                }
              >
                {card}
              </button>
            );
          })}
        </div>
        <div className="modifier-row">
          {MODIFIERS.map((modifier) => (
            <button
              key={modifier}
              className="card"
              aria-pressed={hand.modifiers.includes(modifier)}
              onClick={() =>
                setHand({ ...hand, bust: false, modifiers: toggle(hand.modifiers, modifier) })
              }
            >
              {modifier}
            </button>
          ))}
        </div>
        <button
          className="card bust"
          aria-pressed={hand.bust}
          onClick={() => setHand({ ...EMPTY_HAND, bust: !hand.bust })}
        >
          Bust (0)
        </button>
        <button className="primary" disabled={!canSave} onClick={() => onSave(hand)}>
          Save
        </button>
      </div>
    </dialog>
  );
}
