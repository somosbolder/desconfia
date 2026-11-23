import { createId } from "./createId";

const SESSION_ID_KEY = "desconfia:gameSessionId";
const SENT_ONCE_KEY = "desconfia:gameSessionOnce";

// Used when sessionStorage throws, as in some private windows. The session
// then lasts as long as the page.
let memorySessionId: string | null = null;
let memorySentOnce: string[] = [];

function readStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): boolean {
  try {
    window.sessionStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * The id of this game session, a uuid v4 kept in sessionStorage. A reload
 * keeps it, a new tab starts a new session.
 */
export function getGameSessionId(): string {
  if (typeof window === "undefined") return memorySessionId ?? "";

  const stored = readStorage(SESSION_ID_KEY);
  if (stored) return stored;
  if (memorySessionId) return memorySessionId;

  const id = createId();
  if (!writeStorage(SESSION_ID_KEY, id)) memorySessionId = id;
  return id;
}

/**
 * True the first time `key` is claimed in this game session, false after.
 * Keeps the start and the completion of a phase to one event per session.
 */
export function claimOncePerSession(key: string): boolean {
  if (typeof window === "undefined") return true;

  let claimed: string[] = memorySentOnce;
  const raw = readStorage(SENT_ONCE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) claimed = parsed.map(String);
    } catch {
      // A broken entry counts as nothing claimed yet.
    }
  }

  if (claimed.includes(key)) return false;

  const next = [...claimed, key];
  if (!writeStorage(SENT_ONCE_KEY, JSON.stringify(next))) memorySentOnce = next;
  return true;
}

/** Test helper: forgets the session held in memory. */
export function resetGameSessionForTests(): void {
  memorySessionId = null;
  memorySentOnce = [];
}
