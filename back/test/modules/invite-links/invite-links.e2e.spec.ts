import { randomUUID } from "node:crypto";
import { JwtService } from "@nestjs/jwt";
import { JwtTokenType } from "../../../src/modules/auth/enums/jwt-token-type.enum";
import {
  signInviteCookie,
  verifyInviteCookie,
} from "../../../src/modules/events/invite-cookie";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import { createTestApp, type TestApp } from "../../test-app";
import { DISTINCT_ID, validEvents } from "../events/fixtures";

const SECRET = process.env.INVITE_COOKIE_SECRET as string;

const institutionA = {
  id: randomUUID(),
  email: "a@empresa.exemplo",
  role: Role.Institution,
  institutionSlug: "empresa-a",
  institutionName: "Empresa A",
  isActive: true,
} as User;

const institutionB = {
  id: randomUUID(),
  email: "b@empresa.exemplo",
  role: Role.Institution,
  institutionSlug: "empresa-b",
  institutionName: "Empresa B",
  isActive: true,
} as User;

const notOnboarded = {
  id: randomUUID(),
  email: "nova@empresa.exemplo",
  role: Role.Institution,
  institutionSlug: null,
  isActive: true,
} as User;

const CONSENT = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary", "measurement"] }),
)}`;
const NO_MEASUREMENT = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary"] }),
)}`;

const jwt = new JwtService();

function tokenFor(user: User): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: JwtTokenType.Access,
      jti: randomUUID(),
      iss: process.env.JWT_ISSUER,
    },
    { secret: process.env.JWT_SECRET, expiresIn: "5m" },
  );
}

/** The `gp_invite` value a response wrote, or null. */
function inviteCookieOf(response: Response): string | null {
  const header = response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith("gp_invite="));
  return header ? header.split(";")[0].slice("gp_invite=".length) : null;
}

describe("invite links (e2e)", () => {
  let ctx: TestApp;

  function call(
    method: string,
    path: string,
    { user, body }: { user?: User; body?: unknown } = {},
  ): Promise<Response> {
    return fetch(`${ctx.url}/api/v1${path}`, {
      method,
      headers: {
        ...(user ? { Authorization: `Bearer ${tokenFor(user)}` } : {}),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  function claim(body: unknown, cookie: string): Promise<Response> {
    return fetch(`${ctx.url}/api/v1/invite-links/claim`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify(body),
    });
  }

  function sendEvent(cookie: string) {
    const body = validEvents.supervision_submit();
    return fetch(`${ctx.url}/api/v1/events`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `${CONSENT}; gp_distinct_id=${DISTINCT_ID}; ${cookie}`,
      },
      body: JSON.stringify(body),
    }).then(() => ctx.gameEvents.rows.get(body.eventId));
  }

  beforeAll(async () => {
    ctx = await createTestApp(
      {
        EVENTS_RATE_LIMIT_PER_IP: "10000",
        EVENTS_RATE_LIMIT_PER_SESSION: "10000",
      },
      [institutionA, institutionB, notOnboarded],
    );
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    ctx.inviteLinks.clear();
    ctx.gameEvents.rows.clear();
  });

  describe("the institution's links", () => {
    it("creates a link and derives the group slug from the name", async () => {
      const response = await call("POST", "/invite-links", {
        user: institutionA,
        body: { groupName: "  Equipe de Vendas São Paulo " },
      });

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({
        id: expect.any(String),
        groupName: "Equipe de Vendas São Paulo",
        groupSlug: "equipe-de-vendas-sao-paulo",
        createdAt: expect.any(String),
      });
      expect(ctx.inviteLinks.rows[0].institutionSlug).toBe("empresa-a");
    });

    it("lists only the institution's own links, newest first", async () => {
      ctx.inviteLinks.add("empresa-a", "equipe-1", "Equipe 1");
      ctx.inviteLinks.add("empresa-b", "equipe-1", "Equipe 1");
      ctx.inviteLinks.add("empresa-a", "equipe-2", "Equipe 2");

      const response = await call("GET", "/invite-links", {
        user: institutionA,
      });

      expect(response.status).toBe(200);
      const links = (await response.json()) as { groupSlug: string }[];
      expect(links.map((link) => link.groupSlug)).toEqual([
        "equipe-2",
        "equipe-1",
      ]);
    });

    it("answers 409 to a name that gives an existing slug", async () => {
      ctx.inviteLinks.add("empresa-a", "equipe-de-vendas");

      const response = await call("POST", "/invite-links", {
        user: institutionA,
        body: { groupName: "Equipe de vendas" },
      });

      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ code: "group_exists" });
    });

    it("lets two institutions use the same group", async () => {
      ctx.inviteLinks.add("empresa-b", "equipe-1");

      const response = await call("POST", "/invite-links", {
        user: institutionA,
        body: { groupName: "Equipe 1" },
      });

      expect(response.status).toBe(201);
    });

    it.each([
      ["an empty name", { groupName: "   " }],
      ["a name too long", { groupName: "a".repeat(65) }],
      ["a slug in the body", { groupName: "Equipe", groupSlug: "outro" }],
    ])("answers 400 to %s", async (_, body) => {
      const response = await call("POST", "/invite-links", {
        user: institutionA,
        body,
      });

      expect(response.status).toBe(400);
      expect(ctx.inviteLinks.rows).toEqual([]);
    });

    it("answers 400 to a name without a letter or a digit", async () => {
      const response = await call("POST", "/invite-links", {
        user: institutionA,
        body: { groupName: "!!!" },
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        code: "invalid_group_name",
      });
    });

    it("refuses a body that names another institution", async () => {
      const response = await call("POST", "/invite-links", {
        user: institutionA,
        body: { groupName: "Equipe", institutionSlug: "empresa-b" },
      });

      expect(response.status).toBe(403);
      expect(ctx.inviteLinks.rows).toEqual([]);
    });

    it("deletes the institution's own link", async () => {
      const link = ctx.inviteLinks.add("empresa-a", "equipe-1");

      const response = await call("DELETE", `/invite-links/${link.id}`, {
        user: institutionA,
      });

      expect(response.status).toBe(204);
      expect(ctx.inviteLinks.rows).toEqual([]);
    });

    it("answers 404 to a link of another institution and keeps it", async () => {
      const link = ctx.inviteLinks.add("empresa-b", "equipe-1");

      const response = await call("DELETE", `/invite-links/${link.id}`, {
        user: institutionA,
      });

      expect(response.status).toBe(404);
      expect(ctx.inviteLinks.rows).toHaveLength(1);
    });

    it("answers 400 to an id that is not a uuid", async () => {
      const response = await call("DELETE", "/invite-links/abc", {
        user: institutionA,
      });

      expect(response.status).toBe(400);
    });

    it("refuses a request without a token", async () => {
      expect((await call("GET", "/invite-links")).status).toBe(401);
    });

    it("refuses an institution that has not onboarded", async () => {
      const response = await call("GET", "/invite-links", {
        user: notOnboarded,
      });

      expect(response.status).toBe(403);
    });
  });

  describe("POST /invite-links/claim", () => {
    const pair = { institution: "empresa-a", group: "equipe-1" };

    beforeEach(() => {
      ctx.inviteLinks.add("empresa-a", "equipe-1");
    });

    it("writes a signed gp_invite after the measurement consent", async () => {
      const response = await claim(pair, CONSENT);

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ status: "set" });
      const cookie = inviteCookieOf(response);
      expect(verifyInviteCookie(cookie ?? undefined, SECRET)).toEqual({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
      });
      const header = response.headers.getSetCookie().join("\n");
      expect(header).toMatch(/HttpOnly/);
      expect(header).toMatch(/SameSite=Lax/);
      expect(header).toMatch(/Path=\//);
    });

    it("writes nothing before the measurement consent", async () => {
      for (const cookie of ["", NO_MEASUREMENT]) {
        const response = await claim(pair, cookie);

        expect(await response.json()).toEqual({ status: "no_consent" });
        expect(inviteCookieOf(response)).toBeNull();
      }
    });

    it("writes nothing for a pair that is not in invite_link", async () => {
      const response = await claim(
        { institution: "empresa-a", group: "equipe-9" },
        CONSENT,
      );

      expect(await response.json()).toEqual({ status: "unknown_link" });
      expect(inviteCookieOf(response)).toBeNull();
    });

    it("never replaces a valid gp_invite, even with another institution", async () => {
      ctx.inviteLinks.add("empresa-b", "equipe-1");
      const first = signInviteCookie(
        { institutionSlug: "empresa-b", groupSlug: "equipe-1" },
        SECRET,
      );

      const response = await claim(pair, `${CONSENT}; gp_invite=${first}`);

      expect(await response.json()).toEqual({ status: "kept" });
      expect(inviteCookieOf(response)).toBeNull();
    });

    it("replaces a gp_invite whose signature does not match", async () => {
      const forged = signInviteCookie(
        { institutionSlug: "empresa-b", groupSlug: "equipe-1" },
        "another-secret-with-32-characters!",
      );

      const response = await claim(pair, `${CONSENT}; gp_invite=${forged}`);

      expect(await response.json()).toEqual({ status: "set" });
    });

    it("answers 400 to a body that is not a pair of slugs", async () => {
      const response = await claim(
        { institution: "Empresa A", group: "equipe-1" },
        CONSENT,
      );

      expect(response.status).toBe(400);
    });
  });

  describe("attribution of the events", () => {
    it("attributes the player's events to the first link they opened", async () => {
      ctx.inviteLinks.add("empresa-a", "equipe-1");
      ctx.inviteLinks.add("empresa-b", "equipe-2");
      const first = await claim(
        { institution: "empresa-a", group: "equipe-1" },
        CONSENT,
      );
      const cookie = `gp_invite=${inviteCookieOf(first)}`;

      // A second link later in the same browser changes nothing.
      const second = await claim(
        { institution: "empresa-b", group: "equipe-2" },
        `${CONSENT}; ${cookie}`,
      );
      expect(await second.json()).toEqual({ status: "kept" });

      expect(await sendEvent(cookie)).toMatchObject({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
      });
    });

    it("stops attributing a deleted link and keeps its old events", async () => {
      const link = ctx.inviteLinks.add("empresa-a", "equipe-1");
      const response = await claim(
        { institution: "empresa-a", group: "equipe-1" },
        CONSENT,
      );
      const cookie = `gp_invite=${inviteCookieOf(response)}`;
      const before = await sendEvent(cookie);

      await call("DELETE", `/invite-links/${link.id}`, { user: institutionA });

      const after = await sendEvent(cookie);
      expect(before).toMatchObject({ institutionSlug: "empresa-a" });
      expect(after).toMatchObject({ institutionSlug: null, groupSlug: null });
      const late = await claim(
        { institution: "empresa-a", group: "equipe-1" },
        CONSENT,
      );
      expect(await late.json()).toEqual({ status: "unknown_link" });
      expect(
        [...ctx.gameEvents.rows.values()].filter(
          (row) => row.institutionSlug === "empresa-a",
        ),
      ).toHaveLength(1);
    });

    it("leaves a player without a link out of every institution", async () => {
      expect(await sendEvent("")).toMatchObject({
        institutionSlug: null,
        groupSlug: null,
      });
    });
  });
});
