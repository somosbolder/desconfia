import {
  clearGameEventQueue,
  flushGameEventQueue,
  GAME_EVENTS_ENDPOINT,
  GAME_EVENTS_QUEUE_KEY,
  type GameEventBody,
  MAX_QUEUE_SIZE,
  resetGameEventQueueForTests,
  sendGameEvent,
} from "./gameEventsApi";

let counter = 0;

function makeEvent(overrides: Partial<GameEventBody> = {}): GameEventBody {
  counter += 1;
  return {
    eventId: `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`,
    sessionId: "11111111-1111-4111-8111-111111111111",
    type: "progression_start",
    schemaVersion: 1,
    contentVersion: "fase1-2026.11",
    timestamp: new Date().toISOString(),
    metadata: { level_id: "level_01", step: "level" },
    ...overrides,
  };
}

function response(status: number) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status });
}

function queued(): GameEventBody[] {
  const raw = window.localStorage.getItem(GAME_EVENTS_QUEUE_KEY);
  return raw
    ? (JSON.parse(raw) as { body: GameEventBody }[]).map((item) => item.body)
    : [];
}

function sentIds(fetchMock: jest.Mock): string[] {
  return fetchMock.mock.calls.map(
    ([, init]) => JSON.parse(init.body as string).eventId,
  );
}

// Lets the async flush started by sendGameEvent run to its end.
async function settle() {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
}

function setConsent(categories: string[] | null) {
  // biome-ignore lint/suspicious/noDocumentCookie: test setup
  document.cookie =
    categories === null
      ? "cc_cookie=; max-age=0; path=/"
      : `cc_cookie=${encodeURIComponent(JSON.stringify({ categories }))}; path=/`;
}

describe("gameEventsApi", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    setConsent(["necessary", "measurement"]);
    jest.useFakeTimers();
    window.localStorage.clear();
    resetGameEventQueueForTests();
    fetchMock = jest.fn(() => response(202));
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("neither queues nor sends without the measurement consent", async () => {
    setConsent(["necessary", "analytics"]);
    sendGameEvent(makeEvent());
    await settle();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(queued()).toEqual([]);
  });

  it("keeps the queue but sends nothing once the consent is gone", async () => {
    fetchMock.mockImplementation(() => response(503));
    sendGameEvent(makeEvent());
    await settle();
    fetchMock.mockClear();
    setConsent(null);

    await flushGameEventQueue();

    expect(fetchMock).not.toHaveBeenCalled();
    clearGameEventQueue();
    expect(queued()).toEqual([]);
  });

  it("posts the event as JSON to the API on the same origin", async () => {
    const event = makeEvent();
    sendGameEvent(event);
    await settle();

    expect(fetchMock).toHaveBeenCalledWith(GAME_EVENTS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
      credentials: "same-origin",
      keepalive: true,
    });
    expect(queued()).toEqual([]);
  });

  it("retries after a network failure with the same eventId", async () => {
    fetchMock.mockImplementationOnce(() =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    const event = makeEvent();

    sendGameEvent(event);
    await settle();
    expect(queued()).toEqual([event]);

    await jest.advanceTimersByTimeAsync(2_000);

    expect(sentIds(fetchMock)).toEqual([event.eventId, event.eventId]);
    expect(queued()).toEqual([]);
  });

  it("retries a 5xx and a 429 with backoff", async () => {
    fetchMock
      .mockImplementationOnce(() => response(503))
      .mockImplementationOnce(() => response(429));
    const event = makeEvent();

    sendGameEvent(event);
    await settle();
    await jest.advanceTimersByTimeAsync(2_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // The second wait doubles.
    await jest.advanceTimersByTimeAsync(3_999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(1);

    expect(sentIds(fetchMock)).toEqual([
      event.eventId,
      event.eventId,
      event.eventId,
    ]);
    expect(queued()).toEqual([]);
  });

  it("drops an event the API refuses with a 4xx", async () => {
    fetchMock.mockImplementationOnce(() => response(400));

    sendGameEvent(makeEvent());
    await settle();
    await jest.advanceTimersByTimeAsync(60_000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(queued()).toEqual([]);
  });

  it("keeps the order and sends each event once after an outage", async () => {
    fetchMock.mockImplementation(() =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    const first = makeEvent();
    const second = makeEvent();
    sendGameEvent(first);
    await settle();
    sendGameEvent(second);
    await settle();
    expect(queued()).toEqual([first, second]);

    fetchMock.mockClear();
    fetchMock.mockImplementation(() => response(202));
    window.dispatchEvent(new Event("online"));
    await jest.advanceTimersByTimeAsync(5_000);

    expect(sentIds(fetchMock)).toEqual([first.eventId, second.eventId]);
    expect(queued()).toEqual([]);
  });

  it("sends what an earlier page left in the queue", async () => {
    const left = makeEvent();
    window.localStorage.setItem(
      GAME_EVENTS_QUEUE_KEY,
      JSON.stringify([{ body: left, attempts: 1, nextAttemptAt: 0 }]),
    );

    await flushGameEventQueue();

    expect(sentIds(fetchMock)).toEqual([left.eventId]);
    expect(queued()).toEqual([]);
  });

  it("caps the queue by dropping the oldest events", async () => {
    fetchMock.mockImplementation(() => response(503));
    const events = Array.from({ length: MAX_QUEUE_SIZE + 5 }, () =>
      makeEvent(),
    );
    for (const event of events) sendGameEvent(event);
    await settle();

    const ids = queued().map((event) => event.eventId);
    expect(ids).toHaveLength(MAX_QUEUE_SIZE);
    expect(ids[ids.length - 1]).toBe(events[events.length - 1].eventId);
    expect(ids).not.toContain(events[0].eventId);
  });

  it("hands the queue to sendBeacon on pagehide and keeps it", async () => {
    fetchMock.mockImplementation(() => response(503));
    const sendBeacon = jest.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: sendBeacon,
    });
    const event = makeEvent();
    sendGameEvent(event);
    await settle();

    window.dispatchEvent(new Event("pagehide"));

    expect(sendBeacon).toHaveBeenCalledWith(
      GAME_EVENTS_ENDPOINT,
      expect.any(Blob),
    );
    expect(queued()).toEqual([event]);
  });
});
