import { parseSession, type Session } from "./session";

const SESSION_KEY = "flip7.session";

type SessionStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function loadSession(storage: SessionStorage): Session | null {
  const savedValue = storage.getItem(SESSION_KEY);
  if (savedValue === null) return null;
  let session: Session | null = null;
  try {
    session = parseSession(JSON.parse(savedValue));
  } catch {
    // Invalid JSON is handled the same as a wrong shape.
  }
  if (!session) storage.removeItem(SESSION_KEY);
  return session;
}

export function storeSession(storage: SessionStorage, session: Session | null) {
  if (session) storage.setItem(SESSION_KEY, JSON.stringify(session));
  else storage.removeItem(SESSION_KEY);
}
