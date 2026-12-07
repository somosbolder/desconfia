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
  return new NextRequest("http://localhost:3000/api/institution/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

const form = {
  institutionName: "Empresa A",
  email: "a@empresa.exemplo",
  password: "senha-forte-123",
  termsAccepted: true,
  termsVersion: "2026-11-11",
};

describe("POST /api/institution/register", () => {
  it("forwards the form to the back without a client-sent slug", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    const response = await POST(
      request({ ...form, institutionSlug: "empresa-b" }),
    );

    expect(response.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/password\/register$/);
    expect(JSON.parse(init.body)).toEqual(form);
  });

  it("passes on whether the account waits for the Bolder's release", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Registration received",
          approvalRequired: true,
        }),
        { status: 200 },
      ),
    );

    const response = await POST(request(form));

    expect(await response.json()).toEqual({
      registered: true,
      approvalRequired: true,
    });
  });

  it("tells an outdated terms version apart from other bad input", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Outdated terms version" }), {
        status: 400,
      }),
    );

    const response = await POST(request(form));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "outdated_terms" });
  });

  it("tells an e-mail that already has an account apart", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ statusCode: 409, code: "email_unavailable" }),
        { status: 409 },
      ),
    );

    const response = await POST(request(form));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "email_unavailable" });
  });

  it("answers a slug conflict as a generic failure", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ statusCode: 409 }), { status: 409 }),
    );

    expect((await POST(request(form))).status).toBe(502);
  });

  it("passes a rate limit through", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 429 }));

    expect((await POST(request(form))).status).toBe(429);
  });

  it("answers 502 when the back is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect((await POST(request(form))).status).toBe(502);
  });
});
