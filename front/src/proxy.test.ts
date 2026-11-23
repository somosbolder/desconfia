/**
 * @jest-environment node
 */
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";

const mockAuth = jest.fn();
jest.mock("./auth.config", () => ({
  auth: () => mockAuth(),
}));

import { config, DISTINCT_ID_COOKIE, proxy } from "./proxy";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const CONSENTED = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary", "measurement"] }),
)}`;

function request(cookie: string | undefined = CONSENTED, path = "/game") {
  return new NextRequest(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

describe("proxy", () => {
  it("gives a new visitor an anonymous id cookie", async () => {
    const response = await proxy(request());

    const cookie = response.cookies.get(DISTINCT_ID_COOKIE);
    expect(cookie?.value).toMatch(UUID_V4);
    expect(cookie).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 400 * 24 * 60 * 60,
    });

    const header = response.headers.get("set-cookie") ?? "";
    expect(header).toContain("HttpOnly");
    expect(header).toMatch(/SameSite=lax/i);
  });

  it("creates no id before the measurement consent", async () => {
    expect(
      (await proxy(request(""))).cookies.get(DISTINCT_ID_COOKIE),
    ).toBeUndefined();
    const onlyDiagnostics = `cc_cookie=${encodeURIComponent(
      JSON.stringify({ categories: ["necessary", "analytics"] }),
    )}`;
    expect(
      (await proxy(request(onlyDiagnostics))).cookies.get(DISTINCT_ID_COOKIE),
    ).toBeUndefined();
  });

  it("keeps the id of a returning visitor", async () => {
    const response = await proxy(
      request(
        `${CONSENTED}; ${DISTINCT_ID_COOKIE}=0b7c5f0e-2f4a-4c1e-9d3b-1a2b3c4d5e6f`,
      ),
    );

    expect(response.cookies.get(DISTINCT_ID_COOKIE)).toBeUndefined();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("lets the request through", async () => {
    const response = await proxy(request());

    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("runs on pages, not on the API or static files", () => {
    const matches = (url: string) =>
      unstable_doesMiddlewareMatch({ config, url });

    expect(matches("/")).toBe(true);
    expect(matches("/game")).toBe(true);
    expect(matches("/api/v1/events")).toBe(false);
    expect(matches("/api/tts/synthesize")).toBe(false);
    expect(matches("/_next/static/chunks/main.js")).toBe(false);
    expect(matches("/assets/maps/archive-mvp/map.json")).toBe(false);
    expect(matches("/favicon.ico")).toBe(false);
    expect(matches("/institution")).toBe(true);
    expect(matches("/institution/termos")).toBe(true);
  });

  it("sends institution routes through the dashboard gate", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await proxy(request(CONSENTED, "/institution"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login");
  });

  it("leaves the game out of the dashboard gate", async () => {
    mockAuth.mockReset();

    await proxy(request());

    expect(mockAuth).not.toHaveBeenCalled();
  });
});
