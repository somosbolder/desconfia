import { randomUUID } from "node:crypto";

/**
 * One valid event per type, as the front sends them. Each call gets fresh
 * ids, so a test that wants a duplicate reuses the same object.
 */
export const SESSION_ID = "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f";
export const DISTINCT_ID = "0b8f4f2e-3c1d-4e5f-9a6b-7c8d9e0f1a2b";

function envelope() {
  return {
    eventId: randomUUID(),
    sessionId: SESSION_ID,
    schemaVersion: 1,
    contentVersion: "fase1-2026.11",
    // A minute ago: the back refuses a timestamp far from its own clock.
    timestamp: new Date(Date.now() - 60_000).toISOString(),
  };
}

export const validEvents = {
  progression_start_level: () => ({
    ...envelope(),
    type: "progression_start",
    metadata: { level_id: "level_01", step: "level" },
  }),
  progression_start: () => ({
    ...envelope(),
    type: "progression_start",
    metadata: { level_id: "level_01", step: "prompt", floor: 1 },
  }),
  progression_attempt: () => ({
    ...envelope(),
    type: "progression_attempt",
    metadata: {
      level_id: "level_01",
      step: "grounding",
      floor: 2,
      attempt: 1,
      is_correct: false,
      wrong_item_count: 2,
    },
  }),
  progression_complete: () => ({
    ...envelope(),
    type: "progression_complete",
    metadata: {
      level_id: "level_01",
      step: "verification",
      floor: 3,
      attempt_count: 2,
      error_count: 1,
      duration_ms: 45_000,
    },
  }),
  progression_complete_level: () => ({
    ...envelope(),
    type: "progression_complete",
    metadata: {
      level_id: "level_01",
      step: "level",
      duration_ms: 600_000,
      score: 10,
      stars: 3,
      rating: "detetive",
    },
  }),
  clue_open: () => ({
    ...envelope(),
    type: "clue_open",
    metadata: {
      level_id: "level_01",
      floor: 1,
      clue_id: "andar_1_dica_2",
      open_count: 1,
    },
  }),
  supervision_submit: () => ({
    ...envelope(),
    type: "supervision_submit",
    metadata: {
      level_id: "level_01",
      floor: 4,
      decision: "revisar-antes",
      is_correct: true,
      error_count: 0,
    },
  }),
  token_collect: () => ({
    ...envelope(),
    type: "token_collect",
    metadata: {
      level_id: "level_02",
      floor: 3,
      token_id: "t_1",
      balance: 2,
    },
  }),
  token_spend: () => ({
    ...envelope(),
    type: "token_spend",
    metadata: {
      level_id: "level_02",
      floor: 4,
      cost: 3,
      spent: 3,
      balance: 1,
    },
  }),
  laser_hit: () => ({
    ...envelope(),
    type: "laser_hit",
    metadata: {
      level_id: "level_01",
      floor: 2,
      laser_id: "laser_2_a",
      hit_count: 1,
    },
  }),
};

export type EventFixture = ReturnType<
  (typeof validEvents)[keyof typeof validEvents]
>;
