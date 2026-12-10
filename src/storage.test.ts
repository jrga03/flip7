import { describe, expect, it } from "vitest";
import { newSession, saveHand } from "./session";
import { loadSession, storeSession } from "./storage";

const memoryStorage = (entries: Record<string, string> = {}) => {
  const values = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    keys: () => [...values.keys()],
  };
};

describe("session storage", () => {
  it("loads nothing when nothing is saved", () => {
    expect(loadSession(memoryStorage())).toBeNull();
  });

  it("loads the Session it stored, with saved Hands", () => {
    const storage = memoryStorage();
    const session = saveHand(newSession(["Ana", "Ben"]), 1, {
      numbers: [3, 7],
      modifiers: ["x2"],
      bust: false,
    });
    storeSession(storage, session);
    expect(loadSession(storage)).toEqual(session);
  });

  it("removes the saved Session when given null", () => {
    const storage = memoryStorage();
    storeSession(storage, newSession(["Ana", "Ben"]));
    storeSession(storage, null);
    expect(storage.keys()).toEqual([]);
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["a wrong shape", JSON.stringify({ players: ["Ana"], rounds: [], ended: false })],
  ])("removes %s and loads nothing", (_, savedValue) => {
    const storage = memoryStorage({ "flip7.session": savedValue });
    expect(loadSession(storage)).toBeNull();
    expect(storage.keys()).toEqual([]);
  });
});
