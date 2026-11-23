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
    "http://localhost:3000/api/institution/password-reset/confirm",
    { method: "POST", body: JSON.stringify(body) },
  );
}

const form = { token: "token-do-email", newPassword: "Senha-Nova-Empresa-2" };

describe("POST /api/institution/password-reset/confirm", () => {
  it("forwards the token and the new password to the back", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    const response = await POST(request(form));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ updated: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/password\/reset\/confirm$/);
    expect(JSON.parse(init.body)).toEqual(form);
  });

  it("reports a used or expired link as invalid_link", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

    const response = await POST(request(form));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_link" });
  });

  it("tells a bad password apart from a bad link", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 400 }));

    const response = await POST(request(form));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid" });
  });

  it("answers 502 when the back is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect((await POST(request(form))).status).toBe(502);
  });
});
