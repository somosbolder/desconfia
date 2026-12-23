/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { GET } from "./route";

jest.mock("next/headers", () => ({
  headers: jest.fn(async () => new Headers({ cookie: "authjs.session=x" })),
}));
jest.mock("next-auth/jwt", () => ({ getToken: jest.fn() }));

const getTokenMock = getToken as jest.Mock;
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  getTokenMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function request(search = ""): NextRequest {
  return new NextRequest(
    `http://localhost:3000/api/institution/dashboard/benchmark${search}`,
  );
}

function backendCall(): { url: URL; headers: Headers } {
  const [url, init] = fetchMock.mock.calls[0];
  return { url: new URL(url), headers: new Headers(init.headers) };
}

describe("GET /api/institution/dashboard/benchmark", () => {
  it("answers 401 without calling the back when there is no session", async () => {
    getTokenMock.mockResolvedValue(null);

    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards the session's access token as Bearer", async () => {
    getTokenMock.mockResolvedValue({ accessToken: "token-empresa-a" });
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ institutionSlug: "empresa-a" })),
    );

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ institutionSlug: "empresa-a" });
    const { url, headers } = backendCall();
    expect(url.pathname).toBe("/api/v1/dashboard/benchmark");
    expect(headers.get("Authorization")).toBe("Bearer token-empresa-a");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
  });

  it("forwards the filters and never a client-sent institution", async () => {
    getTokenMock.mockResolvedValue({ accessToken: "token-empresa-a" });
    fetchMock.mockResolvedValue(new Response("{}"));

    await GET(
      request(
        "?from=2026-11-01&to=2026-11-18&group=equipe-vendas&phase=level_01" +
          "&institutionSlug=empresa-b&institution=empresa-b&slug=empresa-b",
      ),
    );

    const { url } = backendCall();
    expect(Object.fromEntries(url.searchParams)).toEqual({
      from: "2026-11-01",
      to: "2026-11-18",
      group: "equipe-vendas",
      phase: "level_01",
    });
  });

  it("rejects a malformed filter before calling the back", async () => {
    getTokenMock.mockResolvedValue({ accessToken: "token-empresa-a" });

    const response = await GET(request("?from=01/11/2026"));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    400, 401, 403,
  ])("passes a %i from the back through", async (status) => {
    getTokenMock.mockResolvedValue({ accessToken: "token-empresa-a" });
    fetchMock.mockResolvedValue(new Response("{}", { status }));

    expect((await GET(request())).status).toBe(status);
  });

  it("answers 502 when the back fails or is unreachable", async () => {
    getTokenMock.mockResolvedValue({ accessToken: "token-empresa-a" });
    jest.spyOn(console, "error").mockImplementation(() => {});

    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    expect((await GET(request())).status).toBe(502);

    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect((await GET(request())).status).toBe(502);
  });
});
