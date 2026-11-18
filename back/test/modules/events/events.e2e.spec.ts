import { createTestApp, type TestApp } from "../../test-app";
import { DISTINCT_ID, SESSION_ID, validEvents } from "./fixtures";

const INVITE_COOKIES =
  "gp_invite_institution=empresa-a; gp_invite_group=equipe-1";

async function send(
  url: string,
  body: unknown,
  cookie?: string,
): Promise<Response> {
  return fetch(`${url}/api/v1/events`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/v1/events", () => {
  let ctx: TestApp;

  beforeAll(async () => {
    ctx = await createTestApp();
    ctx.inviteLinks.add("empresa-a", "equipe-1");
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    ctx.gameEvents.rows.clear();
  });

  describe("valid events", () => {
    it.each(
      Object.entries(validEvents),
    )("stores a %s and answers 202", async (_, make) => {
      const body = make();
      const response = await send(
        ctx.url,
        body,
        `gp_distinct_id=${DISTINCT_ID}`,
      );
      expect(response.status).toBe(202);
      expect(await response.json()).toEqual({ accepted: true });
      expect(ctx.gameEvents.rows.get(body.eventId)).toEqual({
        eventId: body.eventId,
        userId: DISTINCT_ID,
        sessionId: SESSION_ID,
        type: body.type,
        schemaVersion: 1,
        contentVersion: body.contentVersion,
        institutionSlug: null,
        groupSlug: null,
        metadata: body.metadata,
        timestamp: body.timestamp,
      });
    });

    it("inserts with ON CONFLICT on eventId", async () => {
      await send(ctx.url, validEvents.clue_open());
      expect(ctx.gameEvents.statements.at(-1)).toMatch(
        /ON CONFLICT \("eventId"\) DO NOTHING/,
      );
    });
  });

  describe("idempotency", () => {
    it("answers 202 to a resent event and stores it once", async () => {
      const body = validEvents.progression_attempt();
      const first = await send(ctx.url, body);
      const second = await send(ctx.url, { ...body });
      expect(first.status).toBe(202);
      expect(second.status).toBe(202);
      expect(await second.json()).toEqual({ accepted: true });
      expect(ctx.gameEvents.rows.size).toBe(1);
    });
  });

  describe("invalid bodies answer 400 and store nothing", () => {
    function withMetadata(extra: Record<string, unknown>) {
      const event = validEvents.supervision_submit();
      return { ...event, metadata: { ...event.metadata, ...extra } };
    }

    it.each([
      ["an unknown key in the metadata", withMetadata({ comment: "x" })],
      [
        "free text in decision",
        withMetadata({ decision: "Eu revisaria antes de enviar" }),
      ],
      [
        "a missing floor",
        (() => {
          const event = validEvents.progression_start();
          const { floor: _floor, ...metadata } = event.metadata;
          return { ...event, metadata };
        })(),
      ],
      [
        "the institution in the body",
        { ...validEvents.clue_open(), institutionSlug: "empresa-a" },
      ],
      [
        "another schemaVersion",
        { ...validEvents.clue_open(), schemaVersion: 2 },
      ],
      ["a body that is not an object", "evento"],
    ])("%s", async (_, body) => {
      const response = await send(ctx.url, body);
      expect(response.status).toBe(400);
      expect(ctx.gameEvents.rows.size).toBe(0);
    });

    it("says which field failed, without echoing values", async () => {
      const response = await send(
        ctx.url,
        withMetadata({ decision: "texto livre com dado pessoal" }),
      );
      const body = await response.json();
      expect(body.issues).toEqual([
        { path: "metadata.decision", code: "invalid_format" },
      ]);
      expect(JSON.stringify(body)).not.toContain("dado pessoal");
    });
  });

  describe("player id", () => {
    it("stores a null userId without the cookie, never a random one", async () => {
      const body = validEvents.clue_open();
      expect((await send(ctx.url, body)).status).toBe(202);
      expect(ctx.gameEvents.rows.get(body.eventId)?.userId).toBeNull();
    });
  });

  describe("attribution", () => {
    it("copies a pair that exists in invite_link", async () => {
      const body = validEvents.clue_open();
      await send(ctx.url, body, INVITE_COOKIES);
      expect(ctx.gameEvents.rows.get(body.eventId)).toMatchObject({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
      });
    });

    it.each([
      [
        "an unknown group",
        "gp_invite_institution=empresa-a; gp_invite_group=equipe-9",
      ],
      [
        "an unknown institution",
        "gp_invite_institution=empresa-x; gp_invite_group=equipe-1",
      ],
      ["only the institution cookie", "gp_invite_institution=empresa-a"],
      ["only the group cookie", "gp_invite_group=equipe-1"],
    ])("leaves both null for %s", async (_, cookie) => {
      const body = validEvents.clue_open();
      expect((await send(ctx.url, body, cookie)).status).toBe(202);
      expect(ctx.gameEvents.rows.get(body.eventId)).toMatchObject({
        institutionSlug: null,
        groupSlug: null,
      });
    });

    it("leaves both null without invite cookies", async () => {
      const body = validEvents.clue_open();
      await send(ctx.url, body, `gp_distinct_id=${DISTINCT_ID}`);
      expect(ctx.gameEvents.rows.get(body.eventId)).toMatchObject({
        userId: DISTINCT_ID,
        institutionSlug: null,
        groupSlug: null,
      });
    });
  });
});
