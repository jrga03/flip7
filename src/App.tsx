import { useState } from "react";
import { CardPicker } from "./CardPicker";
import { ScoreTable, ScoreTableOverlay } from "./ScoreTable";
import {
  canFinishRound,
  canUndoFinishRound,
  currentRound,
  finishRound,
  type Hand,
  newSession,
  nextUnscoredPlayer,
  roundScoreLabel,
  saveHand,
  type Session,
  standings,
  totals,
  undoFinishRound,
  unscoredPlayerCount,
  winners,
} from "./session";
import { Setup } from "./Setup";
import { loadSession, storeSession } from "./storage";

function App() {
  const [session, setSession] = useState(() => loadSession(localStorage));
  const [lastPlayers, setLastPlayers] = useState<string[]>([]);

  const changeSession = (changedSession: Session | null) => {
    storeSession(localStorage, changedSession);
    setSession(changedSession);
  };

  const startSession = (players: string[]) => {
    changeSession(newSession(players));
    navigator.storage?.persist?.().catch(() => {});
  };

  const endSession = () => {
    if (session) setLastPlayers(session.players);
    changeSession(null);
  };

  if (!session) return <Setup initialPlayers={lastPlayers} onStart={startSession} />;
  if (session.ended)
    return (
      <WinnerScreen
        session={session}
        onUndo={() => changeSession(undoFinishRound(session))}
        onNewSession={endSession}
      />
    );
  return (
    <MainScreen
      session={session}
      onChange={changeSession}
      onNewSession={() => confirm("Discard this Session?") && endSession()}
    />
  );
}

function MainScreen({
  session,
  onChange,
  onNewSession,
}: {
  session: Session;
  onChange: (session: Session) => void;
  onNewSession: () => void;
}) {
  const [pickerPlayerIndex, setPickerPlayerIndex] = useState<number | null>(null);
  const [isScoreTableOpen, setIsScoreTableOpen] = useState(false);
  const round = currentRound(session);
  const playerTotals = totals(session);
  const waitingCount = unscoredPlayerCount(session);

  const save = (playerIndex: number, hand: Hand) => {
    const updatedSession = saveHand(session, playerIndex, hand);
    onChange(updatedSession);
    setPickerPlayerIndex(nextUnscoredPlayer(updatedSession, playerIndex));
  };

  return (
    <main className="two-pane">
      <div className="screen">
        <header className="row spread screen-header">
          <h1>Round {session.rounds.length}</h1>
          <div className="row">
            {canUndoFinishRound(session) && (
              <button
                aria-label="Undo Finish Round"
                onClick={() => onChange(undoFinishRound(session))}
              >
                Undo
              </button>
            )}
            <button className="score-table-button" onClick={() => setIsScoreTableOpen(true)}>
              Score Table
            </button>
            <button onClick={onNewSession}>New Session</button>
          </div>
        </header>
        <ul className="player-list">
          {session.players.map((name, playerIndex) => (
            <li key={name}>
              <button className="player-row" onClick={() => setPickerPlayerIndex(playerIndex)}>
                <span className="name">{name}</span>
                <RoundScoreLabel hand={round[playerIndex]} />
                <span className="total">{playerTotals[playerIndex]}</span>
              </button>
            </li>
          ))}
        </ul>
        <button
          className="primary"
          disabled={!canFinishRound(session)}
          onClick={() => onChange(finishRound(session))}
        >
          {waitingCount > 0
            ? `Waiting for ${waitingCount} ${waitingCount === 1 ? "Player" : "Players"}`
            : "Finish Round"}
        </button>
      </div>
      <section className="score-table-pane" aria-labelledby="score-table-title">
        <h2 id="score-table-title">Score Table</h2>
        <ScoreTable session={session} />
      </section>
      {isScoreTableOpen && (
        <ScoreTableOverlay session={session} onClose={() => setIsScoreTableOpen(false)} />
      )}
      {pickerPlayerIndex !== null && (
        <CardPicker
          key={pickerPlayerIndex}
          playerName={session.players[pickerPlayerIndex]}
          savedHand={round[pickerPlayerIndex]}
          onSave={(hand) => save(pickerPlayerIndex, hand)}
          onCancel={() => setPickerPlayerIndex(null)}
        />
      )}
    </main>
  );
}

function WinnerScreen({
  session,
  onUndo,
  onNewSession,
}: {
  session: Session;
  onUndo: () => void;
  onNewSession: () => void;
}) {
  return (
    <main className="screen">
      <h1>{winners(session).join(" & ")} won!</h1>
      <ol className="standings">
        {standings(session).map(({ name, total }) => (
          <li key={name}>
            <span className="name">{name}</span>
            <span className="total">{total}</span>
          </li>
        ))}
      </ol>
      <button className="primary" onClick={onNewSession}>
        New Session
      </button>
      <button onClick={onUndo}>Undo Finish Round</button>
    </main>
  );
}

function RoundScoreLabel({ hand }: { hand: Hand | null }) {
  if (!hand) return <span className="chip needs">Needs score</span>;
  return <span className="round-score">{roundScoreLabel(hand)}</span>;
}

export default App;
