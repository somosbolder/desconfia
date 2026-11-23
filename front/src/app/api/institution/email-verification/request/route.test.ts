/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { POST } from "./route";

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function request(body: unknown): NextRequest {
  return new NextRequest(
    "http://localhost:3000/api/institution/email-verification/request",
    { method: "POST", body: JSON.stringify(body) },
  );
}

describe("POST /api/institution/email-verification/request", () => {
  it("forwards only the e-mail to the back", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    const response = await POST(
      request({ email: "contato@empresa.exemplo", role: "admin" }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ requested: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/password\/verify-email\/request$/);
    expect(JSON.parse(init.body)).toEqual({
      email: "contato@empresa.exemplo",
    });
  });

  it("passes a rate limit through", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 429 }));

    const response = await POST(request({ email: "contato@empresa.exemplo" }));

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "too_many_requests" });
  });

  it("answers 502 when the back is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    const response = await POST(request({ email: "contato@empresa.exemplo" }));

    expect(response.status).toBe(502);
  });
});
