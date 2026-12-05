// PROTOTYPE, throwaway: three score-entry variants for "Prototype the score entry flow" (jrga03/flip7#4).
// Open /prototype.html?variant=A|B|C. State is in memory only.
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./prototype.css";

const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MODIFIERS = ["+2", "+4", "+6", "+8", "+10", "x2"] as const;
type Modifier = (typeof MODIFIERS)[number];
type Hand = { numbers: number[]; modifiers: Modifier[]; bust: boolean };
type Round = (Hand | null)[];
type Phase = "setup" | "playing" | "won";

const EMPTY_HAND: Hand = { numbers: [], modifiers: [], bust: false };
const BUST_HAND: Hand = { numbers: [], modifiers: [], bust: true };

function roundScore(hand: Hand) {
  if (hand.bust) return 0;
  const numberSum = hand.numbers.reduce((sum, n) => sum + n, 0);
  const doubled = hand.modifiers.includes("x2") ? numberSum * 2 : numberSum;
  const bonus = hand.modifiers
    .filter((m) => m !== "x2")
    .reduce((sum, m) => sum + Number(m.slice(1)), 0);
  return doubled + bonus + (hand.numbers.length === 7 ? 15 : 0);
}

function useSession() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [players, setPlayers] = useState<string[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);

  const totals = players.map((_, i) =>
    rounds.reduce((t, r) => t + (r[i] ? roundScore(r[i]) : 0), 0)
  );
  const currentRound = rounds[rounds.length - 1] ?? [];
  const roundComplete = currentRound.length > 0 && currentRound.every(Boolean);

  function start(names: string[]) {
    setPlayers(names);
    setRounds([names.map(() => null)]);
    setPhase("playing");
  }

  function setHand(playerIndex: number, hand: Hand) {
    setRounds((rs) =>
      rs.map((r, i) => (i === rs.length - 1 ? r.map((h, p) => (p === playerIndex ? hand : h)) : r))
    );
  }

  function finishRound() {
    const top = Math.max(...totals);
    const leaders = totals.filter((t) => t === top).length;
    if (top >= 200 && leaders === 1) setPhase("won");
    else setRounds((rs) => [...rs, players.map(() => null)]);
  }

  function loadNearlyWon() {
    const names = ["Ana", "Ben", "Cai", "Dee"];
    const hand = (numbers: number[], modifiers: Modifier[] = []): Hand => ({
      numbers,
      modifiers,
      bust: false,
    });
    setPlayers(names);
    setRounds([
      [hand([12, 11, 10, 9], ["x2"]), hand([5, 6]), BUST_HAND, hand([8, 7, 3])],
      [
        hand([12, 10, 8, 5, 3], ["+10"]),
        hand([11, 9, 7], ["+4"]),
        hand([12, 1, 2, 3, 4, 5, 6]),
        BUST_HAND,
      ],
      [hand([12, 11, 9, 8, 7], ["x2", "+8"]), BUST_HAND, hand([10, 9]), hand([12, 11, 10], ["+6"])],
      names.map(() => null),
    ]);
    setPhase("playing");
  }

  return {
    phase,
    players,
    rounds,
    totals,
    currentRound,
    roundComplete,
    start,
    setHand,
    finishRound,
    loadNearlyWon,
    reset: () => setPhase("setup"),
  };
}
type SessionApi = ReturnType<typeof useSession>;

function Setup({ session }: { session: SessionApi }) {
  const [names, setNames] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const add = () => {
    if (draft.trim()) setNames([...names, draft.trim()]);
    setDraft("");
  };
  return (
    <main className="screen">
      <h1>New Session</h1>
      <p className="muted">Add Players in table order.</p>
      <form className="row" onSubmit={(e) => (e.preventDefault(), add())}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Player name"
          autoFocus
        />
        <button type="submit">Add</button>
      </form>
      <ol className="setup-list">
        {names.map((name, i) => (
          <li key={i}>
            {name}
            <button className="link" onClick={() => setNames(names.filter((_, j) => j !== i))}>
              Remove
            </button>
          </li>
        ))}
      </ol>
      <button className="primary" disabled={names.length < 2} onClick={() => session.start(names)}>
        Start Session
      </button>
      <button className="link" onClick={session.loadNearlyWon}>
        Demo: load a Session near 200
      </button>
    </main>
  );
}

function scoreLabel(hand: Hand | null) {
  if (!hand) return "—";
  return hand.bust ? "Bust" : String(roundScore(hand));
}

function CardPicker({ hand, onChange }: { hand: Hand; onChange: (hand: Hand) => void }) {
  const toggleNumber = (n: number) =>
    onChange({
      ...hand,
      bust: false,
      numbers: hand.numbers.includes(n)
        ? hand.numbers.filter((x) => x !== n)
        : [...hand.numbers, n],
    });
  const toggleModifier = (m: Modifier) =>
    onChange({
      ...hand,
      bust: false,
      modifiers: hand.modifiers.includes(m)
        ? hand.modifiers.filter((x) => x !== m)
        : [...hand.modifiers, m],
    });
  return (
    <div className="picker">
      <div className="preview">
        <span className="big">{hand.bust ? "Bust" : roundScore(hand)}</span>
        {hand.numbers.length === 7 && !hand.bust && <span className="badge">Flip 7 +15</span>}
      </div>
      <div className="number-grid">
        {NUMBERS.map((n) => (
          <button
            key={n}
            className={`card ${hand.numbers.includes(n) ? "on" : ""}`}
            onClick={() => toggleNumber(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="modifier-row">
        {MODIFIERS.map((m) => (
          <button
            key={m}
            className={`card mod ${hand.modifiers.includes(m) ? "on" : ""}`}
            onClick={() => toggleModifier(m)}
          >
            {m}
          </button>
        ))}
      </div>
      <button className={`bust ${hand.bust ? "on" : ""}`} onClick={() => onChange(BUST_HAND)}>
        Bust (0)
      </button>
    </div>
  );
}

function ScoreTable({ session, onClose }: { session: SessionApi; onClose: () => void }) {
  return (
    <div className="overlay">
      <main className="screen">
        <header className="row spread">
          <h2>Score Table</h2>
          <button onClick={onClose}>Close</button>
        </header>
        <ScoreGrid session={session} />
      </main>
    </div>
  );
}

function ScoreGrid({
  session,
  onCell,
  selected,
}: {
  session: SessionApi;
  onCell?: (p: number) => void;
  selected?: number | null;
}) {
  const last = session.rounds.length - 1;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Round</th>
            {session.players.map((p) => (
              <th key={p}>{p}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {session.rounds.map((round, r) => (
            <tr key={r} className={r === last ? "current" : ""}>
              <td>{r + 1}</td>
              {round.map((hand, p) => (
                <td
                  key={p}
                  className={`${!hand ? "pending" : ""} ${r === last && selected === p ? "selected" : ""}`}
                  onClick={r === last && onCell ? () => onCell(p) : undefined}
                >
                  {scoreLabel(hand)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>Total</th>
            {session.totals.map((t, i) => (
              <th key={i}>{t}</th>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Winner({ session }: { session: SessionApi }) {
  const ranked = session.players
    .map((name, i) => ({ name, total: session.totals[i] }))
    .sort((a, b) => b.total - a.total);
  return (
    <main className="screen winner">
      <p className="muted">Winner</p>
      <h1 className="big">{ranked[0].name}</h1>
      <ol>
        {ranked.map((r) => (
          <li key={r.name} className="row spread">
            <span>{r.name}</span>
            <strong>{r.total}</strong>
          </li>
        ))}
      </ol>
      <button className="primary" onClick={session.reset}>
        New Session
      </button>
    </main>
  );
}

function NextRoundButton({ session }: { session: SessionApi }) {
  const waiting = session.currentRound.filter((h) => !h).length;
  return (
    <button className="primary" disabled={!session.roundComplete} onClick={session.finishRound}>
      {waiting ? `Waiting for ${waiting} Player${waiting > 1 ? "s" : ""}` : "Finish Round"}
    </button>
  );
}

// A: Totals list; tapping a Player opens the card picker as a bottom sheet.
function VariantA({ session }: { session: SessionApi }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<Hand>(EMPTY_HAND);
  const [showTable, setShowTable] = useState(false);
  const open = (p: number) => {
    setDraft(session.currentRound[p] ?? EMPTY_HAND);
    setEditing(p);
  };
  return (
    <main className="screen">
      <header className="row spread">
        <h2>Round {session.rounds.length}</h2>
        <button onClick={() => setShowTable(true)}>Score Table</button>
      </header>
      <ul className="player-list">
        {session.players.map((name, p) => {
          const hand = session.currentRound[p];
          return (
            <li key={name}>
              <button className="player-row" onClick={() => open(p)}>
                <span className="name">{name}</span>
                <span className={`chip ${hand ? "" : "needs"}`}>
                  {hand ? scoreLabel(hand) : "Needs score"}
                </span>
                <span className="total">{session.totals[p]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <NextRoundButton session={session} />
      {editing !== null && (
        <div className="sheet-backdrop" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <header className="row spread">
              <h3>{session.players[editing]}</h3>
              <button onClick={() => setEditing(null)}>Cancel</button>
            </header>
            <CardPicker hand={draft} onChange={setDraft} />
            <button
              className="primary"
              onClick={() => {
                session.setHand(editing, draft);
                setEditing(null);
              }}
            >
              Save
            </button>
          </div>
        </div>
      )}
      {showTable && <ScoreTable session={session} onClose={() => setShowTable(false)} />}
    </main>
  );
}

// B: Wizard; walks each Player in table order, full screen, then a Round summary.
function VariantB({ session }: { session: SessionApi }) {
  const firstPending = session.currentRound.findIndex((h) => !h);
  const [step, setStep] = useState<number | null>(firstPending === -1 ? null : firstPending);
  const [draft, setDraft] = useState<Hand>(session.currentRound[step ?? 0] ?? EMPTY_HAND);
  const [showTable, setShowTable] = useState(false);
  const roundNumber = session.rounds.length;

  useEffect(() => {
    const pending = session.currentRound.findIndex((h) => !h);
    setStep(pending === -1 ? null : pending);
    setDraft(EMPTY_HAND);
  }, [roundNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (p: number) => {
    setStep(p);
    setDraft(session.currentRound[p] ?? EMPTY_HAND);
  };
  const save = () => {
    if (step === null) return;
    session.setHand(step, draft);
    const nextPending = session.currentRound.findIndex((h, i) => !h && i !== step);
    if (nextPending === -1) setStep(null);
    else goTo(nextPending);
  };

  if (step === null) {
    return (
      <main className="screen">
        <header className="row spread">
          <h2>Round {roundNumber} done</h2>
          <button onClick={() => setShowTable(true)}>Score Table</button>
        </header>
        <p className="muted">Tap a Player to fix their Round Score.</p>
        <ul className="player-list">
          {session.players.map((name, p) => (
            <li key={name}>
              <button className="player-row" onClick={() => goTo(p)}>
                <span className="name">{name}</span>
                <span className="chip">{scoreLabel(session.currentRound[p])}</span>
                <span className="total">{session.totals[p]}</span>
              </button>
            </li>
          ))}
        </ul>
        <NextRoundButton session={session} />
        {showTable && <ScoreTable session={session} onClose={() => setShowTable(false)} />}
      </main>
    );
  }

  return (
    <main className="screen">
      <nav className="dots">
        {session.players.map((name, p) => (
          <button
            key={name}
            className={`dot ${p === step ? "here" : session.currentRound[p] ? "done" : ""}`}
            onClick={() => goTo(p)}
          >
            {name[0]}
          </button>
        ))}
      </nav>
      <p className="muted">
        Round {roundNumber} · Player {step + 1} of {session.players.length} · Total{" "}
        {session.totals[step]}
      </p>
      <h1>{session.players[step]}</h1>
      <CardPicker hand={draft} onChange={setDraft} />
      <button className="primary" onClick={save}>
        Save and next
      </button>
    </main>
  );
}

// C: Score Table first; tap a current-Round cell, picker docks below the table and saves live.
function VariantC({ session }: { session: SessionApi }) {
  const [selected, setSelected] = useState<number | null>(null);
  const hand = selected === null ? null : (session.currentRound[selected] ?? EMPTY_HAND);
  return (
    <main className="screen split">
      <ScoreGrid session={session} selected={selected} onCell={(p) => setSelected(p)} />
      {selected !== null && hand ? (
        <section className="dock">
          <header className="row spread">
            <h3>
              {session.players[selected]} · Round {session.rounds.length}
            </h3>
            <button onClick={() => setSelected(null)}>Done</button>
          </header>
          <CardPicker hand={hand} onChange={(h) => session.setHand(selected, h)} />
        </section>
      ) : (
        <p className="muted">Tap a cell in the highlighted row to score that Player.</p>
      )}
      <NextRoundButton session={session} />
    </main>
  );
}

const VARIANTS = {
  A: ["List + sheet", VariantA],
  B: ["Round wizard", VariantB],
  C: ["Table first", VariantC],
} as const;
type VariantKey = keyof typeof VARIANTS;
const KEYS = Object.keys(VARIANTS) as VariantKey[];

function PrototypeSwitcher({
  current,
  onChange,
}: {
  current: VariantKey;
  onChange: (k: VariantKey) => void;
}) {
  const step = (delta: number) =>
    onChange(KEYS[(KEYS.indexOf(current) + delta + KEYS.length) % KEYS.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="switcher">
      <button onClick={() => step(-1)}>←</button>
      <span>
        {current} ({VARIANTS[current][0]})
      </span>
      <button onClick={() => step(1)}>→</button>
    </div>
  );
}

function Prototype() {
  const session = useSession();
  const initial = new URLSearchParams(location.search).get("variant") as VariantKey;
  const [variant, setVariant] = useState<VariantKey>(KEYS.includes(initial) ? initial : "A");
  const changeVariant = (k: VariantKey) => {
    history.replaceState(null, "", `?variant=${k}`);
    setVariant(k);
  };
  const Variant = VARIANTS[variant][1];
  return (
    <>
      {session.phase === "setup" && <Setup session={session} />}
      {session.phase === "playing" && <Variant key={variant} session={session} />}
      {session.phase === "won" && <Winner session={session} />}
      <details className="state">
        <summary>state</summary>
        <pre>
          {JSON.stringify(
            {
              phase: session.phase,
              totals: session.totals,
              rounds: session.rounds.map((r) => r.map(scoreLabel)),
            },
            null,
            1
          )}
        </pre>
      </details>
      {import.meta.env.DEV && <PrototypeSwitcher current={variant} onChange={changeVariant} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Prototype />
  </StrictMode>
);
