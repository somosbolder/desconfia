import { randomUUID } from "node:crypto";
import { signInviteCookie } from "../../../src/modules/events/invite-cookie";
import { createTestApp, type TestApp } from "../../test-app";
import { DISTINCT_ID, SESSION_ID, validEvents } from "./fixtures";

const SECRET = process.env.INVITE_COOKIE_SECRET as string;

function inviteCookie(institutionSlug: string, groupSlug: string): string {
  return `gp_invite=${signInviteCookie({ institutionSlug, groupSlug }, SECRET)}`;
}

const INVITE_COOKIES = inviteCookie("empresa-a", "equipe-1");

const CONSENT_COOKIE = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary", "measurement"] }),
)}`;

const PLAYER_COOKIE = `${CONSENT_COOKIE}; gp_distinct_id=${DISTINCT_ID}`;

/**
 * Sends the player cookie unless `cookie` is null, plus any extra cookies.
 * The parser keeps the first value of a repeated cookie.
 */
async function send(
  url: string,
  body: unknown,
  cookie: string | null = "",
): Promise<Response> {
  const header =
    cookie === null ? null : [PLAYER_COOKIE, cookie].filter(Boolean).join("; ");
  return fetch(`${url}/api/v1/events`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(header ? { cookie: header } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/v1/events", () => {
  let ctx: TestApp;

  beforeAll(async () => {
    // High limits, so the contract tests never hit the rate limit.
    ctx = await createTestApp({
      EVENTS_RATE_LIMIT_PER_IP: "10000",
      EVENTS_RATE_LIMIT_PER_SESSION: "10000",
    });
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
    it("answers 400 without the cookie and stores nothing", async () => {
      const body = validEvents.clue_open();
      const response = await fetch(`${ctx.url}/api/v1/events`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: CONSENT_COOKIE },
        body: JSON.stringify(body),
      });
      expect(response.status).toBe(400);
      expect((await response.json()).code).toBe("missing_player");
      expect(ctx.gameEvents.rows.size).toBe(0);
    });

    it("answers 400 when the cookie is not a uuid", async () => {
      const body = validEvents.clue_open();
      const response = await fetch(`${ctx.url}/api/v1/events`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${CONSENT_COOKIE}; gp_distinct_id=abc`,
        },
        body: JSON.stringify(body),
      });
      expect(response.status).toBe(400);
      expect(ctx.gameEvents.rows.size).toBe(0);
    });
  });

  describe("consent", () => {
    it("stores nothing without the measurement consent", async () => {
      const body = validEvents.clue_open();
      const response = await send(ctx.url, body, null);
      // No consent cookie and no player cookie: the consent check comes first.
      expect(response.status).toBe(202);
      expect(await response.json()).toEqual({ accepted: false });
      expect(ctx.gameEvents.rows.size).toBe(0);
    });

    it("stores nothing with only the diagnostics consent", async () => {
      const body = validEvents.clue_open();
      const diagnostics = `cc_cookie=${encodeURIComponent(
        JSON.stringify({ categories: ["necessary", "analytics"] }),
      )}`;
      const response = await fetch(`${ctx.url}/api/v1/events`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${diagnostics}; gp_distinct_id=${DISTINCT_ID}`,
        },
        body: JSON.stringify(body),
      });
      expect(await response.json()).toEqual({ accepted: false });
      expect(ctx.gameEvents.rows.size).toBe(0);
    });
  });

  describe("timestamp", () => {
    it.each([
      ["ten minutes ahead", 10 * 60 * 1000],
      ["eight days old", -8 * 24 * 60 * 60 * 1000],
    ])("refuses a timestamp %s", async (_, offset) => {
      const body = {
        ...validEvents.clue_open(),
        timestamp: new Date(Date.now() + offset).toISOString(),
      };
      const response = await send(ctx.url, body);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        code: "timestamp_out_of_range",
      });
      expect(ctx.gameEvents.rows.size).toBe(0);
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
      ["an unknown group", inviteCookie("empresa-a", "equipe-9")],
      ["an unknown institution", inviteCookie("empresa-x", "equipe-1")],
      [
        "a pair signed with another key",
        `gp_invite=${signInviteCookie(
          { institutionSlug: "empresa-a", groupSlug: "equipe-1" },
          "another-secret-with-at-least-32-chars",
        )}`,
      ],
      [
        "the old plain cookies",
        "gp_invite_institution=empresa-a; gp_invite_group=equipe-1",
      ],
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

describe("POST /api/v1/events rate limit", () => {
  function event(sessionId: string) {
    return { ...validEvents.clue_open(), sessionId };
  }

  it("answers 429 past the limit of one session", async () => {
    const ctx = await createTestApp({
      EVENTS_RATE_LIMIT_PER_IP: "100",
      EVENTS_RATE_LIMIT_PER_SESSION: "3",
    });
    try {
      const sessionId = randomUUID();
      const statuses: number[] = [];
      for (let i = 0; i < 4; i++) {
        statuses.push((await send(ctx.url, event(sessionId))).status);
      }
      expect(statuses).toEqual([202, 202, 202, 429]);
      // Another session from the same IP still gets through.
      expect((await send(ctx.url, event(randomUUID()))).status).toBe(202);
      expect(ctx.gameEvents.rows.size).toBe(4);
    } finally {
      await ctx.app.close();
    }
  });

  it("answers 429 past the limit of one IP, across sessions", async () => {
    const ctx = await createTestApp({
      EVENTS_RATE_LIMIT_PER_IP: "3",
      EVENTS_RATE_LIMIT_PER_SESSION: "100",
    });
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 4; i++) {
        statuses.push((await send(ctx.url, event(randomUUID()))).status);
      }
      expect(statuses).toEqual([202, 202, 202, 429]);
    } finally {
      await ctx.app.close();
    }
  });

  it("counts invalid bodies against the IP limit", async () => {
    const ctx = await createTestApp({
      EVENTS_RATE_LIMIT_PER_IP: "2",
      EVENTS_RATE_LIMIT_PER_SESSION: "100",
    });
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 3; i++) {
        statuses.push((await send(ctx.url, { junk: true })).status);
      }
      expect(statuses).toEqual([400, 400, 429]);
    } finally {
      await ctx.app.close();
    }
  });
});
