import { useEffect, useRef, useState } from "react";
import {
  canPickCard,
  EMPTY_HAND,
  FLIP_7_BONUS,
  type Hand,
  isFlip7,
  isValidHand,
  MODIFIERS,
  NUMBER_CARDS,
  pickCard,
  roundScoreLabel,
  toggleBust,
} from "./session";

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
          {isFlip7(hand) && <span className="badge">Flip 7 +{FLIP_7_BONUS}</span>}
        </div>
        <div className="number-grid">
          {NUMBER_CARDS.map((card) => (
            <button
              key={card}
              className="card"
              aria-pressed={hand.numbers.includes(card)}
              disabled={!canPickCard(hand, card)}
              onClick={() => setHand(pickCard(hand, card))}
            >
              {card}
            </button>
          ))}
        </div>
        <div className="modifier-row">
          {MODIFIERS.map((modifier) => (
            <button
              key={modifier}
              className="card"
              aria-pressed={hand.modifiers.includes(modifier)}
              onClick={() => setHand(pickCard(hand, modifier))}
            >
              {modifier}
            </button>
          ))}
        </div>
        <button
          className="card bust"
          aria-pressed={hand.bust}
          onClick={() => setHand(toggleBust(hand))}
        >
          Bust (0)
        </button>
        <button className="primary" disabled={!isValidHand(hand)} onClick={() => onSave(hand)}>
          Save
        </button>
      </div>
    </dialog>
  );
}
