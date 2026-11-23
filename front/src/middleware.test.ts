/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

const mockAuth = jest.fn();
jest.mock("./auth.config", () => ({
  auth: () => mockAuth(),
}));

import { config, middleware } from "./middleware";

function makeRequest(path: string): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`);
}

function institutionSession(
  overrides: Partial<{
    institutionSlug: string | null;
    termsAccepted: boolean;
  }> = {},
) {
  return {
    user: {
      role: "institution",
      institutionSlug: "empresa-teste",
      termsAccepted: true,
      ...overrides,
    },
  };
}

describe("middleware: institution routes gated by the NextAuth session", () => {
  beforeEach(() => {
    mockAuth.mockReset();
  });

  it("redirects to /login with the requested path when there is no session", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await middleware(makeRequest("/institution"));

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("redirect")).toBe("/institution");
  });

  it("redirects a player session to /login", async () => {
    mockAuth.mockResolvedValue({ user: { role: "player" } });

    const response = await middleware(makeRequest("/institution"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login");
  });

  it("lets an onboarded institution that accepted the terms through", async () => {
    mockAuth.mockResolvedValue(institutionSession());

    const response = await middleware(makeRequest("/institution"));

    expect(response.status).toBe(200);
  });

  it("sends an institution without a slug to onboarding", async () => {
    mockAuth.mockResolvedValue(institutionSession({ institutionSlug: null }));

    const response = await middleware(makeRequest("/institution"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain(
      "/institution/onboarding",
    );
  });

  it("lets an institution without a slug reach onboarding itself", async () => {
    mockAuth.mockResolvedValue(institutionSession({ institutionSlug: null }));

    const response = await middleware(makeRequest("/institution/onboarding"));

    expect(response.status).toBe(200);
  });

  it("sends a new account with neither slug nor terms to onboarding, not to the terms page", async () => {
    mockAuth.mockResolvedValue(
      institutionSession({ institutionSlug: null, termsAccepted: false }),
    );

    const response = await middleware(makeRequest("/institution"));

    expect(response.headers.get("location")).toContain(
      "/institution/onboarding",
    );
  });

  it("keeps an onboarded institution out of the onboarding form", async () => {
    mockAuth.mockResolvedValue(institutionSession());

    const response = await middleware(makeRequest("/institution/onboarding"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe(
      "/institution",
    );
  });

  it("sends an institution without a live acceptance to the terms page", async () => {
    mockAuth.mockResolvedValue(institutionSession({ termsAccepted: false }));

    const response = await middleware(makeRequest("/institution"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/institution/termos");
  });

  it("lets an institution without a live acceptance reach the terms page", async () => {
    mockAuth.mockResolvedValue(institutionSession({ termsAccepted: false }));

    const response = await middleware(makeRequest("/institution/termos"));

    expect(response.status).toBe(200);
  });

  it("sends an institution that already accepted away from the terms page", async () => {
    mockAuth.mockResolvedValue(institutionSession());

    const response = await middleware(makeRequest("/institution/termos"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe(
      "/institution",
    );
  });
});

describe("middleware matcher", () => {
  it("covers only the institution routes, so the game needs no session", () => {
    expect(config.matcher).toEqual(["/institution/:path*"]);
  });
});
