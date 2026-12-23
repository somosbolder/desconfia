import { gameEventBodySchema } from "../../../src/modules/events/game-event-body.schema";
import { validEvents } from "./fixtures";

function parse(body: unknown) {
  return gameEventBodySchema.safeParse(body);
}

function issuePaths(body: unknown): string[] {
  const result = parse(body);
  if (result.success) return [];
  return result.error.issues.map((issue) => issue.path.join("."));
}

describe("game event contract, schemaVersion 1", () => {
  it.each(Object.entries(validEvents))("accepts a valid %s", (_, make) => {
    const body = make();
    const result = parse(body);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(body);
  });

  describe("envelope", () => {
    it.each([
      "eventId",
      "sessionId",
      "schemaVersion",
      "contentVersion",
      "timestamp",
      "type",
      "metadata",
    ])("requires %s", (field) => {
      const body: Record<string, unknown> = validEvents.clue_open();
      delete body[field];
      expect(parse(body).success).toBe(false);
    });

    it("rejects an eventId that is not a uuid v4", () => {
      const body = {
        ...validEvents.clue_open(),
        eventId: "1b4e28ba-2fa1-11d2-883f-0016d3cca427",
      };
      expect(issuePaths(body)).toEqual(["eventId"]);
    });

    it("rejects a sessionId that is not a uuid", () => {
      const body = { ...validEvents.clue_open(), sessionId: "sessao-1" };
      expect(issuePaths(body)).toEqual(["sessionId"]);
    });

    it("rejects another schemaVersion", () => {
      const body = { ...validEvents.clue_open(), schemaVersion: 2 };
      expect(issuePaths(body)).toEqual(["schemaVersion"]);
    });

    it.each([
      "",
      "a".repeat(33),
      "fase 1",
      "fase1/2026",
    ])("rejects the contentVersion %j", (contentVersion) => {
      const body = { ...validEvents.clue_open(), contentVersion };
      expect(issuePaths(body)).toEqual(["contentVersion"]);
    });

    it.each([
      "18/11/2026",
      "2026-11-18",
      "agora",
    ])("rejects the timestamp %j", (timestamp) => {
      const body = { ...validEvents.clue_open(), timestamp };
      expect(issuePaths(body)).toEqual(["timestamp"]);
    });

    it("accepts a timestamp with an offset", () => {
      const body = {
        ...validEvents.clue_open(),
        timestamp: "2026-11-18T10:45:00-03:00",
      };
      expect(parse(body).success).toBe(true);
    });

    it("rejects an unknown type", () => {
      const body = { ...validEvents.clue_open(), type: "game_over" };
      expect(parse(body).success).toBe(false);
    });

    it("rejects an unknown key in the envelope", () => {
      const body = { ...validEvents.clue_open(), extra: 1 };
      expect(parse(body).success).toBe(false);
    });

    it.each([
      "institutionSlug",
      "groupSlug",
      "userId",
    ])("rejects %s in the body, which only comes from cookies", (field) => {
      const body = { ...validEvents.clue_open(), [field]: "empresa-a" };
      expect(parse(body).success).toBe(false);
    });
  });

  describe("metadata", () => {
    it("rejects an unknown key", () => {
      const event = validEvents.progression_attempt();
      const body = {
        ...event,
        metadata: { ...event.metadata, phase_name: "fase-1" },
      };
      expect(parse(body).success).toBe(false);
    });

    it("rejects the metadata of another type", () => {
      const body = {
        ...validEvents.clue_open(),
        metadata: validEvents.supervision_submit().metadata,
      };
      expect(parse(body).success).toBe(false);
    });

    it.each([
      ["clue_open", "clue_id"],
      ["supervision_submit", "decision"],
      ["token_collect", "token_id"],
      ["laser_hit", "laser_id"],
    ] as const)("rejects free text in %s.%s", (type, field) => {
      const event = validEvents[type]();
      const body = {
        ...event,
        metadata: {
          ...event.metadata,
          [field]: "Eu acho que a IA errou porque o texto não cita a fonte",
        },
      };
      expect(issuePaths(body)).toEqual([`metadata.${field}`]);
    });

    it("rejects free text in progression_complete.rating", () => {
      const event = validEvents.progression_complete_level();
      const body = {
        ...event,
        metadata: { ...event.metadata, rating: "Muito bom!" },
      };
      expect(issuePaths(body)).toEqual(["metadata.rating"]);
    });

    it.each([
      "level_1",
      "fase_01",
      "level_001",
    ])("rejects the level_id %j", (levelId) => {
      const event = validEvents.clue_open();
      const body = {
        ...event,
        metadata: { ...event.metadata, level_id: levelId },
      };
      expect(issuePaths(body)).toEqual(["metadata.level_id"]);
    });

    it.each([
      "context",
      "ambiguity",
      "protocol",
      "boss",
    ])("accepts the Fase 2 step %j", (step) => {
      const event = validEvents.progression_attempt();
      const body = { ...event, metadata: { ...event.metadata, step } };
      expect(parse(body).success).toBe(true);
    });

    it("rejects an unknown step", () => {
      const event = validEvents.progression_start();
      const body = {
        ...event,
        metadata: { ...event.metadata, step: "minigame" },
      };
      expect(issuePaths(body)).toEqual(["metadata.step"]);
    });

    it.each([0, 5, 1.5, "1"])("rejects the floor %j", (floor) => {
      const event = validEvents.clue_open();
      const body = { ...event, metadata: { ...event.metadata, floor } };
      expect(issuePaths(body)).toEqual(["metadata.floor"]);
    });

    it.each([
      "progression_start",
      "progression_complete",
    ] as const)("requires the floor in %s when step is not level", (type) => {
      const event = validEvents[type]();
      const { floor: _floor, ...metadata } = event.metadata;
      expect(issuePaths({ ...event, metadata })).toEqual(["metadata.floor"]);
    });

    it.each([
      "progression_start_level",
      "progression_complete_level",
    ] as const)("accepts %s without a floor", (name) => {
      expect(validEvents[name]().metadata).not.toHaveProperty("floor");
      expect(parse(validEvents[name]()).success).toBe(true);
    });

    it.each([
      ["progression_attempt", "floor"],
      ["progression_attempt", "attempt"],
      ["progression_attempt", "is_correct"],
      ["clue_open", "floor"],
      ["clue_open", "clue_id"],
      ["clue_open", "open_count"],
      ["supervision_submit", "floor"],
      ["supervision_submit", "decision"],
      ["supervision_submit", "is_correct"],
      ["supervision_submit", "error_count"],
      ["token_collect", "token_id"],
      ["token_collect", "balance"],
      ["token_spend", "floor"],
      ["token_spend", "cost"],
      ["token_spend", "spent"],
      ["token_spend", "balance"],
      ["laser_hit", "laser_id"],
      ["laser_hit", "hit_count"],
    ] as const)("requires %s.%s", (type, field) => {
      const event = validEvents[type]();
      const metadata: Record<string, unknown> = { ...event.metadata };
      delete metadata[field];
      expect(issuePaths({ ...event, metadata })).toEqual([`metadata.${field}`]);
    });

    it.each([
      ["attempt", 0],
      ["wrong_item_count", -1],
    ] as const)("rejects progression_attempt.%s = %j", (field, value) => {
      const event = validEvents.progression_attempt();
      const body = {
        ...event,
        metadata: { ...event.metadata, [field]: value },
      };
      expect(issuePaths(body)).toEqual([`metadata.${field}`]);
    });

    it.each([
      [[]],
      [["sw_1"]],
      [["objetivo:b1", "contexto:b2"]],
    ])("accepts progression_attempt.choice_ids = %j", (choice_ids) => {
      const event = validEvents.progression_attempt();
      const metadata = { ...event.metadata, choice_ids };
      expect(parse({ ...event, metadata }).success).toBe(true);
    });

    it.each([
      [["Texto livre"]],
      [["a:b:c"]],
      [["sw_1:"]],
      [["x".repeat(65)]],
    ])("rejects progression_attempt.choice_ids = %j", (choice_ids) => {
      const event = validEvents.progression_attempt();
      const metadata = { ...event.metadata, choice_ids };
      expect(issuePaths({ ...event, metadata })).toEqual([
        "metadata.choice_ids.0",
      ]);
    });

    it("rejects more than 32 choice_ids", () => {
      const event = validEvents.progression_attempt();
      const metadata = { ...event.metadata, choice_ids: Array(33).fill("a") };
      expect(issuePaths({ ...event, metadata })).toEqual([
        "metadata.choice_ids",
      ]);
    });

    it.each([
      ["attempt_count", 0],
      ["error_count", -1],
      ["duration_ms", -1],
      ["duration_ms", 86_400_001],
      ["score", -1],
      ["stars", -0.25],
      ["stars", 1.1],
      ["stars", 5.25],
      ["stars", 1e20],
    ] as const)("rejects progression_complete.%s = %j", (field, value) => {
      const event = validEvents.progression_complete();
      const body = {
        ...event,
        metadata: { ...event.metadata, [field]: value },
      };
      expect(issuePaths(body)).toEqual([`metadata.${field}`]);
    });

    it.each([0, 3, 4.5, 4.75, 5])("accepts %j stars, in quarters", (stars) => {
      const event = validEvents.progression_complete();
      const metadata = { ...event.metadata, stars };
      expect(parse({ ...event, metadata }).success).toBe(true);
    });

    it("accepts token_collect without a floor", () => {
      const event = validEvents.token_collect();
      const { floor: _floor, ...metadata } = event.metadata;
      expect(parse({ ...event, metadata }).success).toBe(true);
    });

    it.each([
      ["cost", 0],
      ["cost", 101],
      ["spent", -1],
      ["spent", 4],
      ["balance", -1],
    ] as const)("rejects token_spend.%s = %j", (field, value) => {
      const event = validEvents.token_spend();
      const body = {
        ...event,
        metadata: { ...event.metadata, spent: 0, [field]: value },
      };
      expect(issuePaths(body)).toEqual([`metadata.${field}`]);
    });

    it("accepts laser_hit without a floor", () => {
      const event = validEvents.laser_hit();
      const { floor: _floor, ...metadata } = event.metadata;
      expect(parse({ ...event, metadata }).success).toBe(true);
    });

    it("rejects hit_count 0 in laser_hit", () => {
      const event = validEvents.laser_hit();
      const body = { ...event, metadata: { ...event.metadata, hit_count: 0 } };
      expect(issuePaths(body)).toEqual(["metadata.hit_count"]);
    });

    it("rejects open_count 0 in clue_open", () => {
      const event = validEvents.clue_open();
      const body = { ...event, metadata: { ...event.metadata, open_count: 0 } };
      expect(issuePaths(body)).toEqual(["metadata.open_count"]);
    });

    it("rejects is_correct that is not a boolean", () => {
      const event = validEvents.supervision_submit();
      const body = {
        ...event,
        metadata: { ...event.metadata, is_correct: "true" },
      };
      expect(issuePaths(body)).toEqual(["metadata.is_correct"]);
    });
  });
});
