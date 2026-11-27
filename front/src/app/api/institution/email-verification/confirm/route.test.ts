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
    "http://localhost:3000/api/institution/email-verification/confirm",
    { method: "POST", body: JSON.stringify(body) },
  );
}

describe("POST /api/institution/email-verification/confirm", () => {
  it("forwards only the token to the back", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    const response = await POST(request({ token: "abc", userId: "outro" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      verified: true,
      approvalRequired: false,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/password\/verify-email\/confirm$/);
    expect(JSON.parse(init.body)).toEqual({ token: "abc" });
  });

  it("passes on that the account still waits for the Bolder's release", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ message: "E-mail verified", approvalRequired: true }),
        { status: 200 },
      ),
    );

    const response = await POST(request({ token: "abc" }));

    expect(await response.json()).toEqual({
      verified: true,
      approvalRequired: true,
    });
  });

  it("turns the back's 401 into invalid_link", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

    const response = await POST(request({ token: "usado" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_link" });
  });

  it("answers 502 when the back is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    const response = await POST(request({ token: "abc" }));

    expect(response.status).toBe(502);
  });
});
