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

function runJwt(params: Partial<JwtParams>): JWT | null {
  return authConfig.callbacks.jwt({
    token: {},
    ...params,
  } as JwtParams) as JWT | null;
}

const inOneHour = () => new Date(Date.now() + 3_600_000).toISOString();

describe("auth.config jwt callback", () => {
  it("keeps the back's identity and tokens on sign-in", () => {
    const token = runJwt({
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

  it("ends the session once the back's access token has expired", () => {
    const token = runJwt({
      token: {
        role: "institution",
        accessToken: "access",
        accessTokenExpiresAt: new Date(Date.now() - 1000).toISOString(),
      },
    });

    expect(token).toBeNull();
  });

  it("applies the slug and the acceptance sent by update()", () => {
    const token = runJwt({
      token: {
        institutionSlug: null,
        termsAccepted: false,
        accessTokenExpiresAt: inOneHour(),
      },
      trigger: "update",
      session: { institutionSlug: "empresa-a", termsAccepted: true },
    });

    expect(token).toMatchObject({
      institutionSlug: "empresa-a",
      termsAccepted: true,
    });
  });

  it("never lets update() withdraw a recorded acceptance", () => {
    const token = runJwt({
      token: { termsAccepted: true, accessTokenExpiresAt: inOneHour() },
      trigger: "update",
      session: { termsAccepted: false },
    });

    expect(token?.termsAccepted).toBe(true);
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
