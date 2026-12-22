import posthog from "posthog-js";
import { sendGameEvent } from "@/lib/gameEventsApi";
import { resetGameSessionForTests } from "@/lib/gameSession";
import { analytics, CONTENT_VERSION, toEventId } from "./AnalyticsSystem";

jest.mock("posthog-js", () => ({
  __esModule: true,
  default: { capture: jest.fn() },
}));

jest.mock("@/lib/gameEventsApi", () => ({
  sendGameEvent: jest.fn(),
}));

const capture = posthog.capture as jest.Mock;
const send = sendGameEvent as jest.Mock;

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function sentBodies() {
  return send.mock.calls.map(([body]) => body);
}

describe("analytics", () => {
  beforeEach(() => {
    capture.mockClear();
    send.mockClear();
    window.sessionStorage.clear();
    resetGameSessionForTests();
  });

  it("sends a level start with the level as a property", () => {
    analytics.start({ level_id: "level_01", step: "level" });

    expect(capture.mock.calls).toEqual([
      ["progression_start", { level_id: "level_01", step: "level" }],
    ]);
  });

  it("sends a try at a repair with where it happened and the result", () => {
    analytics.attempt(
      { level_id: "level_01", step: "grounding", floor: 2 },
      { attempt: 1, is_correct: false, wrong_item_count: 2 },
    );

    expect(capture.mock.calls).toEqual([
      [
        "progression_attempt",
        {
          level_id: "level_01",
          step: "grounding",
          floor: 2,
          attempt: 1,
          is_correct: false,
          wrong_item_count: 2,
        },
      ],
    ]);
  });

  it("sends a puzzle completion with its counts", () => {
    analytics.complete(
      { level_id: "level_01", step: "puzzle", floor: 1 },
      { attempt_count: 3, error_count: 2, duration_ms: 40_000 },
    );

    expect(capture.mock.calls).toEqual([
      [
        "progression_complete",
        {
          level_id: "level_01",
          step: "puzzle",
          floor: 1,
          attempt_count: 3,
          error_count: 2,
          duration_ms: 40_000,
        },
      ],
    ]);
  });

  it("sends a talk with Maria as clue_open", () => {
    analytics.clueOpen({
      level_id: "level_01",
      floor: 3,
      clue_id: "maria",
      open_count: 2,
    });

    expect(capture).toHaveBeenCalledWith("clue_open", {
      level_id: "level_01",
      floor: 3,
      clue_id: "maria",
      open_count: 2,
    });
  });

  it("sends the supervision decision as the option id", () => {
    analytics.supervisionSubmit({
      level_id: "level_01",
      floor: 4,
      decision: "contest",
      is_correct: true,
      error_count: 1,
    });

    expect(capture).toHaveBeenCalledWith("supervision_submit", {
      level_id: "level_01",
      floor: 4,
      decision: "contest",
      is_correct: true,
      error_count: 1,
    });
  });

  describe("API body", () => {
    it("wraps each event in the contract envelope", () => {
      analytics.start({ level_id: "level_01", step: "prompt", floor: 1 });

      const [body] = sentBodies();
      expect(body).toEqual({
        eventId: expect.stringMatching(UUID_V4),
        sessionId: expect.stringMatching(UUID_V4),
        type: "progression_start",
        schemaVersion: 1,
        contentVersion: CONTENT_VERSION,
        timestamp: expect.any(String),
        metadata: { level_id: "level_01", step: "prompt", floor: 1 },
      });
      expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
      expect(CONTENT_VERSION).toMatch(/^[A-Za-z0-9._-]{1,32}$/);
    });

    it("gives every event its own eventId and keeps the sessionId", () => {
      analytics.attempt(
        { level_id: "level_01", step: "puzzle", floor: 1 },
        { attempt: 1, is_correct: false },
      );
      analytics.attempt(
        { level_id: "level_01", step: "puzzle", floor: 1 },
        { attempt: 2, is_correct: true },
      );

      const [first, second] = sentBodies();
      expect(first.eventId).not.toBe(second.eventId);
      expect(first.sessionId).toBe(second.sessionId);
      expect(window.sessionStorage.getItem("desconfia:gameSessionId")).toBe(
        first.sessionId,
      );
    });

    it("sends a try with its number, result and wrong items", () => {
      analytics.attempt(
        { level_id: "level_01", step: "grounding", floor: 2 },
        { attempt: 2, is_correct: false, wrong_item_count: 1 },
      );

      expect(sentBodies()[0]).toMatchObject({
        type: "progression_attempt",
        metadata: {
          level_id: "level_01",
          step: "grounding",
          floor: 2,
          attempt: 2,
          is_correct: false,
          wrong_item_count: 1,
        },
      });
    });

    it("sends the picked options as ids, only to the API", () => {
      analytics.attempt(
        { level_id: "level_02", step: "ambiguity", floor: 2 },
        {
          attempt: 1,
          is_correct: true,
          choice_ids: ["SW_1", "círculo:andar2_a.unidades"],
        },
      );

      expect(sentBodies()[0].metadata).toEqual({
        level_id: "level_02",
        step: "ambiguity",
        floor: 2,
        attempt: 1,
        is_correct: true,
        choice_ids: ["sw_1", "circulo:andar2_a_unidades"],
      });
      expect(capture).toHaveBeenCalledWith("progression_attempt", {
        level_id: "level_02",
        step: "ambiguity",
        floor: 2,
        attempt: 1,
        is_correct: true,
      });
    });

    it("sends the level completion with the rating as an id", () => {
      analytics.complete(
        { level_id: "level_01", step: "level" },
        {
          error_count: 3,
          duration_ms: 600_000,
          score: 14,
          stars: 3,
          rating: "ótimo",
        },
      );

      expect(sentBodies()[0]).toMatchObject({
        type: "progression_complete",
        metadata: {
          level_id: "level_01",
          step: "level",
          error_count: 3,
          duration_ms: 600_000,
          score: 14,
          stars: 3,
          rating: "otimo",
        },
      });
    });

    it("leaves out a duration longer than a day", () => {
      analytics.complete(
        { level_id: "level_01", step: "puzzle", floor: 1 },
        { attempt_count: 1, error_count: 0, duration_ms: 90_000_000 },
      );

      expect(sentBodies()[0].metadata).toEqual({
        level_id: "level_01",
        step: "puzzle",
        floor: 1,
        attempt_count: 1,
        error_count: 0,
      });
    });

    it("sends the clue with the Tiled spot name as an id", () => {
      analytics.clueOpen({
        level_id: "level_01",
        floor: 2,
        clue_id: "HS_2_R_CH_1",
        open_count: 1,
      });

      expect(sentBodies()[0]).toMatchObject({
        type: "clue_open",
        metadata: {
          level_id: "level_01",
          floor: 2,
          clue_id: "hs_2_r_ch_1",
          open_count: 1,
        },
      });
    });

    it("sends the supervision decision", () => {
      analytics.supervisionSubmit({
        level_id: "level_01",
        floor: 4,
        decision: "revisar",
        is_correct: true,
        error_count: 0,
      });

      expect(sentBodies()[0]).toMatchObject({
        type: "supervision_submit",
        metadata: {
          level_id: "level_01",
          floor: 4,
          decision: "revisar",
          is_correct: true,
          error_count: 0,
        },
      });
    });

    it("turns any value into an id the API takes", () => {
      expect(toEventId("Sof-IA")).toBe("sof-ia");
      expect(toEventId("mínimo")).toBe("minimo");
      expect(toEventId("HS_1_P")).toBe("hs_1_p");
      expect(toEventId("a b")).toBe("a_b");
      expect(toEventId("")).toBe("unknown");
      expect(toEventId("x".repeat(80))).toHaveLength(64);
    });
  });

  describe("phase start and completion", () => {
    it("go out once per game session", () => {
      const level = { level_id: "level_01", step: "level" } as const;

      analytics.start(level);
      analytics.start(level);
      analytics.complete(level, { score: 10 });
      analytics.complete(level, { score: 12 });

      expect(sentBodies().map((body) => body.type)).toEqual([
        "progression_start",
        "progression_complete",
      ]);
      expect(capture).toHaveBeenCalledTimes(2);
    });

    it("go out again in a new session", () => {
      const level = { level_id: "level_01", step: "level" } as const;

      analytics.start(level);
      window.sessionStorage.clear();
      analytics.start(level);

      const [first, second] = sentBodies();
      expect(sentBodies()).toHaveLength(2);
      expect(first.sessionId).not.toBe(second.sessionId);
    });

    it("do not hold back the start of each repair", () => {
      analytics.start({ level_id: "level_01", step: "prompt", floor: 1 });
      analytics.start({ level_id: "level_01", step: "prompt", floor: 1 });

      expect(send).toHaveBeenCalledTimes(2);
    });
  });

  it("sends an AI token pickup to PostHog and to the API, with the token as an id", () => {
    analytics.tokenCollect({
      level_id: "level_01",
      floor: 2,
      token_id: "T_3",
      balance: 3,
    });

    expect(capture.mock.calls).toEqual([
      [
        "token_collect",
        { level_id: "level_01", floor: 2, token_id: "T_3", balance: 3 },
      ],
    ]);
    expect(sentBodies()).toMatchObject([
      {
        type: "token_collect",
        metadata: {
          level_id: "level_01",
          floor: 2,
          token_id: "t_3",
          balance: 3,
        },
      },
    ]);
  });

  it("sends an AI token spend only to the API", () => {
    analytics.tokenSpend({
      level_id: "level_02",
      floor: 4,
      cost: 3,
      spent: 2,
      balance: 0,
    });

    expect(capture).not.toHaveBeenCalled();
    expect(sentBodies()).toMatchObject([
      {
        type: "token_spend",
        metadata: {
          level_id: "level_02",
          floor: 4,
          cost: 3,
          spent: 2,
          balance: 0,
        },
      },
    ]);
  });

  it("sends the boss fight only to the API", () => {
    const fight = { level_id: "level_02", step: "boss", floor: 4 } as const;

    analytics.start(fight);
    analytics.attempt(fight, { attempt: 2, is_correct: true });
    analytics.complete(fight, { attempt_count: 2, duration_ms: 70_000 });

    expect(capture).not.toHaveBeenCalled();
    expect(sentBodies()).toMatchObject([
      { type: "progression_start", metadata: fight },
      {
        type: "progression_attempt",
        metadata: { ...fight, attempt: 2, is_correct: true },
      },
      {
        type: "progression_complete",
        metadata: { ...fight, attempt_count: 2, duration_ms: 70_000 },
      },
    ]);
  });

  it("sends a laser hit to PostHog and to the API, with the laser as an id", () => {
    analytics.laserHit({
      level_id: "level_01",
      floor: 2,
      laser_id: "Laser 2A",
      hit_count: 3,
    });

    expect(capture.mock.calls).toEqual([
      [
        "laser_hit",
        { level_id: "level_01", floor: 2, laser_id: "Laser 2A", hit_count: 3 },
      ],
    ]);
    expect(sentBodies()).toMatchObject([
      {
        type: "laser_hit",
        metadata: {
          level_id: "level_01",
          floor: 2,
          laser_id: "laser_2a",
          hit_count: 3,
        },
      },
    ]);
  });
});
