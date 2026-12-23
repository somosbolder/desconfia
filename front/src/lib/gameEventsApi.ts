/**
 * Sends game events to the DesconfIA API, `POST /api/v1/events`, on the
 * same origin. nginx forwards `/api/v1/` to the back, so the `gp_distinct_id`
 * cookie goes with every request.
 *
 * Every event goes into a queue in localStorage before the first try. An
 * event leaves the queue when the API accepts it or refuses it for good.
 * A retry sends the same body, with the same `eventId`, and the back ignores
 * an `eventId` it already has, so a retry never counts twice.
 *
 * Nothing is queued or sent without the dashboard measurement consent from
 * the cookie banner. Withdrawing it empties the queue.
 */

import { hasBrowserConsent, MEASUREMENT } from "./consent/categories";

export type GameEventMetadata = Record<
  string,
  string | number | boolean | string[]
>;

/** One event, as `POST /api/v1/events` takes it. */
export interface GameEventBody {
  eventId: string;
  sessionId: string;
  type: string;
  schemaVersion: 1;
  contentVersion: string;
  timestamp: string;
  metadata: GameEventMetadata;
}

interface QueuedEvent {
  body: GameEventBody;
  /** Failed tries so far. */
  attempts: number;
  /** Epoch ms before which the event waits. */
  nextAttemptAt: number;
}

type SendOutcome = "sent" | "drop" | "retry";

export const GAME_EVENTS_ENDPOINT = "/api/v1/events";
export const GAME_EVENTS_QUEUE_KEY = "desconfia:eventQueue:v1";

// Caps keep localStorage small when the API stays down.
export const MAX_QUEUE_SIZE = 200;
const MAX_ATTEMPTS = 20;
const MAX_EVENT_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const BASE_RETRY_DELAY_MS = 2_000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;
// sendBeacon shares a 64 KB budget per page. An event is well under 1 KB.
const MAX_BEACONS = 20;

// Used when localStorage throws, as in some private windows.
let memoryQueue: QueuedEvent[] = [];
let storageWorks = true;

function readQueue(): QueuedEvent[] {
  let queue: QueuedEvent[] = memoryQueue;
  if (storageWorks) {
    try {
      const raw = window.localStorage.getItem(GAME_EVENTS_QUEUE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      queue = Array.isArray(parsed) ? (parsed as QueuedEvent[]) : [];
    } catch {
      queue = memoryQueue;
    }
  }

  const now = Date.now();
  return queue.filter(
    (item) =>
      item?.body?.eventId &&
      item.attempts < MAX_ATTEMPTS &&
      now - Date.parse(item.body.timestamp) < MAX_EVENT_AGE_MS,
  );
}

function writeQueue(queue: QueuedEvent[]): void {
  // The oldest events go first when the queue is full.
  const capped = queue.slice(-MAX_QUEUE_SIZE);
  memoryQueue = capped;
  if (!storageWorks) return;
  try {
    if (capped.length === 0) {
      window.localStorage.removeItem(GAME_EVENTS_QUEUE_KEY);
    } else {
      window.localStorage.setItem(
        GAME_EVENTS_QUEUE_KEY,
        JSON.stringify(capped),
      );
    }
  } catch {
    storageWorks = false;
  }
}

// Each change reads the queue again, so events added during a flush stay.
function removeFromQueue(eventId: string): void {
  writeQueue(readQueue().filter((item) => item.body.eventId !== eventId));
}

function markFailed(eventId: string): void {
  writeQueue(
    readQueue().flatMap((item) => {
      if (item.body.eventId !== eventId) return [item];
      const attempts = item.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) return [];
      return [
        { ...item, attempts, nextAttemptAt: Date.now() + delay(attempts) },
      ];
    }),
  );
}

function delay(attempts: number): number {
  return Math.min(
    BASE_RETRY_DELAY_MS * 2 ** (attempts - 1),
    MAX_RETRY_DELAY_MS,
  );
}

async function post(body: GameEventBody): Promise<SendOutcome> {
  try {
    const response = await fetch(GAME_EVENTS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
      keepalive: true,
    });
    if (response.ok) return "sent";
    // 429 and 5xx may pass later. Any other 4xx will fail the same way.
    if (response.status === 429 || response.status >= 500) return "retry";
    return "drop";
  } catch {
    return "retry";
  }
}

let flushing = false;
let flushAgain = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRetry(): void {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  const queue = readQueue();
  if (queue.length === 0) return;
  const next = Math.min(...queue.map((item) => item.nextAttemptAt));
  retryTimer = setTimeout(
    () => {
      retryTimer = null;
      void flushGameEventQueue();
    },
    Math.max(0, next - Date.now()),
  );
}

/**
 * Sends the events that are due, oldest first. Stops at the first one that
 * should be retried, so a network outage costs one request per flush.
 */
export async function flushGameEventQueue(): Promise<void> {
  if (typeof window === "undefined") return;
  if (flushing) {
    flushAgain = true;
    return;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  if (!hasBrowserConsent(MEASUREMENT)) return;

  flushing = true;
  try {
    for (const item of readQueue()) {
      if (item.nextAttemptAt > Date.now()) continue;
      const outcome = await post(item.body);
      if (outcome === "retry") {
        markFailed(item.body.eventId);
        break;
      }
      removeFromQueue(item.body.eventId);
    }
  } finally {
    flushing = false;
  }

  if (flushAgain) {
    flushAgain = false;
    await flushGameEventQueue();
    return;
  }
  scheduleRetry();
}

/**
 * Hands what is left to sendBeacon when the page goes away. The events stay
 * in the queue: the beacon has no answer, and the next load sends them
 * again with the same `eventId`.
 */
function beaconQueue(): void {
  if (typeof navigator === "undefined" || !navigator.sendBeacon) return;
  if (!hasBrowserConsent(MEASUREMENT)) return;
  for (const item of readQueue().slice(0, MAX_BEACONS)) {
    const blob = new Blob([JSON.stringify(item.body)], {
      type: "application/json",
    });
    if (!navigator.sendBeacon(GAME_EVENTS_ENDPOINT, blob)) break;
  }
}

let initialized = false;

/** Flushes the queue now, when the network comes back and on pagehide. */
export function initGameEventQueue(): void {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;
  window.addEventListener("online", () => {
    void flushGameEventQueue();
  });
  window.addEventListener("pagehide", beaconQueue);
  void flushGameEventQueue();
}

/** Queues one event and tries to send it right away. */
export function sendGameEvent(body: GameEventBody): void {
  if (typeof window === "undefined") return;
  if (!hasBrowserConsent(MEASUREMENT)) return;
  initGameEventQueue();
  writeQueue([...readQueue(), { body, attempts: 0, nextAttemptAt: 0 }]);
  void flushGameEventQueue();
}

/** Drops every queued event, for when the consent is withdrawn. */
export function clearGameEventQueue(): void {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  writeQueue([]);
}

/** Test helper: forgets the state held in memory. */
export function resetGameEventQueueForTests(): void {
  memoryQueue = [];
  storageWorks = true;
  flushing = false;
  flushAgain = false;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
}
