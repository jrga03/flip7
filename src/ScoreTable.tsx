import { useEffect, useRef } from "react";
import { roundScoreLabel, type Session, totals } from "./session";

const TWO_PANE_QUERY = "(min-width: 1024px)";

export function ScoreTable({ session }: { session: Session }) {
  const currentRoundIndex = session.rounds.length - 1;
  return (
    <div className="table-scroll">
      <table className="score-table">
        <thead>
          <tr>
            <th scope="col">Round</th>
            {session.players.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {session.rounds.map((round, roundIndex) => (
            <tr key={roundIndex} aria-current={roundIndex === currentRoundIndex || undefined}>
              <th scope="row">{roundIndex + 1}</th>
              {round.map((hand, playerIndex) => (
                <td key={playerIndex}>{hand && roundScoreLabel(hand)}</td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            {totals(session).map((total, playerIndex) => (
              <td key={playerIndex}>{total}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function ScoreTableOverlay({ session, onClose }: { session: Session; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) dialog?.showModal();
    // The two-pane layout shows the Score Table, so a rotation to it closes the overlay.
    const twoPane = matchMedia(TWO_PANE_QUERY);
    const closeInTwoPane = () => twoPane.matches && dialog?.close();
    twoPane.addEventListener("change", closeInTwoPane);
    return () => twoPane.removeEventListener("change", closeInTwoPane);
  }, []);

  return (
    <dialog ref={dialogRef} className="overlay" aria-labelledby="overlay-title" onClose={onClose}>
      <div className="screen">
        <header className="row spread">
          <h2 id="overlay-title">Score Table</h2>
          <button onClick={onClose}>Close</button>
        </header>
        <ScoreTable session={session} />
      </div>
    </dialog>
  );
}
