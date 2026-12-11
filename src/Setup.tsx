import { useState } from "react";
import { canAddPlayer } from "./session";

export function Setup({
  initialPlayers,
  onStart,
}: {
  initialPlayers: string[];
  onStart: (players: string[]) => void;
}) {
  const [players, setPlayers] = useState(initialPlayers);
  const [draftName, setDraftName] = useState("");
  const name = draftName.trim();
  const canAdd = canAddPlayer(players, name);
  const isDuplicate = name !== "" && !canAdd;

  const add = () => {
    if (!canAdd) return;
    setPlayers([...players, name]);
    setDraftName("");
  };

  const move = (from: number, to: number) => {
    const reordered = [...players];
    [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
    setPlayers(reordered);
  };

  return (
    <main className="screen">
      <h1>Players</h1>
      <p className="muted">Add Players in table order.</p>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          placeholder="Player name"
          aria-label="Player name"
          aria-describedby="duplicate-name"
        />
        <button type="submit" disabled={!canAdd}>
          Add
        </button>
      </form>
      <p id="duplicate-name" className="warning" aria-live="polite">
        {isDuplicate && `${name} is already a Player.`}
      </p>
      <ol className="setup-list">
        {players.map((player, index) => (
          <li key={player}>
            <span className="name">{player}</span>
            <button
              aria-label={`Move ${player} up`}
              disabled={index === 0}
              onClick={() => move(index, index - 1)}
            >
              ↑
            </button>
            <button
              aria-label={`Move ${player} down`}
              disabled={index === players.length - 1}
              onClick={() => move(index, index + 1)}
            >
              ↓
            </button>
            <button onClick={() => setPlayers(players.filter((_, other) => other !== index))}>
              Remove
            </button>
          </li>
        ))}
      </ol>
      <button className="primary" disabled={players.length < 2} onClick={() => onStart(players)}>
        Start Session
      </button>
    </main>
  );
}
