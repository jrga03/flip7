import { useState } from "react";
import { CardPicker } from "./CardPicker";
import {
  currentRound,
  type Hand,
  newSession,
  nextUnscoredPlayer,
  roundScoreLabel,
  saveHand,
  type Session,
  totals,
  unscoredPlayerCount,
} from "./session";
import { Setup } from "./Setup";

function App() {
  const [session, setSession] = useState<Session | null>(null);

  if (!session) return <Setup onStart={(players) => setSession(newSession(players))} />;
  return <MainScreen session={session} onChange={setSession} />;
}

function MainScreen({
  session,
  onChange,
}: {
  session: Session;
  onChange: (session: Session) => void;
}) {
  const [pickerPlayerIndex, setPickerPlayerIndex] = useState<number | null>(null);
  const round = currentRound(session);
  const playerTotals = totals(session);
  const waitingCount = unscoredPlayerCount(session);

  const save = (playerIndex: number, hand: Hand) => {
    const updatedSession = saveHand(session, playerIndex, hand);
    onChange(updatedSession);
    setPickerPlayerIndex(nextUnscoredPlayer(updatedSession, playerIndex));
  };

  return (
    <main className="screen">
      <h1>Round {session.rounds.length}</h1>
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
      <button className="primary" disabled>
        {waitingCount > 0
          ? `Waiting for ${waitingCount} ${waitingCount === 1 ? "Player" : "Players"}`
          : "Finish Round"}
      </button>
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

function RoundScoreLabel({ hand }: { hand: Hand | null }) {
  if (!hand) return <span className="chip needs">Needs score</span>;
  return <span className="round-score">{roundScoreLabel(hand)}</span>;
}

export default App;
