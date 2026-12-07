/**
 * @jest-environment node
 */
// auth.config.ts calls NextAuth() at import time, and next-auth ships ESM
// that Jest does not transform. The stub lets the real `authConfig` load.
jest.mock("next-auth", () => ({
  __esModule: true,
  default: () => ({ auth: jest.fn() }),
}));

import type { Session, User } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { authConfig } from "./auth.config";

type JwtParams = Parameters<typeof authConfig.callbacks.jwt>[0];

function runJwt(params: Partial<JwtParams>): Promise<JWT | null> {
  return authConfig.callbacks.jwt({
    token: {},
    ...params,
  } as JwtParams) as Promise<JWT | null>;
}

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function backProfile(profile: Record<string, unknown>): Response {
  return new Response(JSON.stringify(profile), { status: 200 });
}

const inOneHour = () => new Date(Date.now() + 3_600_000).toISOString();

describe("auth.config jwt callback", () => {
  it("keeps the back's identity and tokens on sign-in", async () => {
    const token = await runJwt({
      user: {
        id: "user-1",
        backendId: "user-1",
        backendRole: "institution",
        institutionSlug: "empresa-a",
        institutionName: "Empresa A",
        termsAccepted: true,
        accessToken: "access",
        accessTokenExpiresAt: inOneHour(),
        refreshToken: "refresh",
      } as User,
    });

    expect(token).toMatchObject({
      userId: "user-1",
      role: "institution",
      institutionSlug: "empresa-a",
      institutionName: "Empresa A",
      termsAccepted: true,
      accessToken: "access",
      refreshToken: "refresh",
    });
  });

  it("ends the session once the back's access token has expired", async () => {
    const token = await runJwt({
      token: {
        role: "institution",
        accessToken: "access",
        accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString(),
      },
    });

    expect(token).toBeNull();
  });

  it("reads the slug and the acceptance from the back on update()", async () => {
    fetchMock.mockResolvedValue(
      backProfile({
        institutionSlug: "empresa-a",
        institutionName: "Empresa A",
        termsAccepted: true,
      }),
    );

    const token = await runJwt({
      token: {
        institutionSlug: null,
        termsAccepted: false,
        accessToken: "access",
        accessTokenExpiresAt: inOneHour(),
      },
      trigger: "update",
      session: {},
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/institution\/me$/);
    expect(new Headers(init.headers).get("Authorization")).toBe(
      "Bearer access",
    );
    expect(token).toMatchObject({
      institutionSlug: "empresa-a",
      institutionName: "Empresa A",
      termsAccepted: true,
    });
  });

  it("does not let update() open the terms gate the back keeps closed", async () => {
    fetchMock.mockResolvedValue(
      backProfile({
        institutionSlug: "empresa-a",
        institutionName: "Empresa A",
        termsAccepted: false,
      }),
    );

    const token = await runJwt({
      token: {
        institutionSlug: "empresa-a",
        termsAccepted: false,
        accessToken: "access",
        accessTokenExpiresAt: inOneHour(),
      },
      trigger: "update",
      session: { termsAccepted: true, institutionSlug: "empresa-b" },
    });

    expect(token).toMatchObject({
      institutionSlug: "empresa-a",
      termsAccepted: false,
    });
  });

  it("keeps the session as it was when the back cannot be read", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

    const token = await runJwt({
      token: {
        institutionSlug: "empresa-a",
        termsAccepted: false,
        accessToken: "access",
        accessTokenExpiresAt: inOneHour(),
      },
      trigger: "update",
      session: { termsAccepted: true },
    });

    expect(token).toMatchObject({
      institutionSlug: "empresa-a",
      termsAccepted: false,
    });
  });

  it("does not call the back outside update()", async () => {
    await runJwt({
      token: { accessToken: "access", accessTokenExpiresAt: inOneHour() },
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("auth.config session callback", () => {
  function runSession(token: Partial<JWT>): Session {
    return authConfig.callbacks.session({
      session: { user: {} } as Session,
      token: token as JWT,
    } as Parameters<typeof authConfig.callbacks.session>[0]) as Session;
  }

  it("exposes the fields the middleware gates on", () => {
    const session = runSession({
      userId: "user-1",
      role: "institution",
      institutionSlug: "empresa-a",
      termsAccepted: true,
    });

    expect(session.user).toMatchObject({
      id: "user-1",
      role: "institution",
      institutionSlug: "empresa-a",
      termsAccepted: true,
    });
  });

  it("reads a missing acceptance as false, so the terms gate holds", () => {
    expect(runSession({ role: "institution" }).user.termsAccepted).toBe(false);
  });

  it("never sends the back's tokens to the browser", () => {
    const session = runSession({
      role: "institution",
      accessToken: "access",
      refreshToken: "refresh",
    });

    expect(JSON.stringify(session)).not.toContain("access");
    expect(JSON.stringify(session)).not.toContain("refresh");
  });
});
