/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";
import { DELETE } from "./route";

jest.mock("@/lib/institution/backend", () => ({
  fetchAsInstitution: jest.fn(),
}));

const fetchAsInstitutionMock = jest.mocked(fetchAsInstitution);

function request(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/institution/account", {
    method: "DELETE",
    body: JSON.stringify(body),
  });
}

beforeEach(() => fetchAsInstitutionMock.mockReset());

describe("DELETE /api/institution/account", () => {
  it("forwards the password to the back with the session token", async () => {
    fetchAsInstitutionMock.mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const response = await DELETE(request({ password: "senha" }));

    expect(response.status).toBe(204);
    const [path, init] = fetchAsInstitutionMock.mock.calls[0];
    expect(path).toBe("/auth/institution/me");
    expect(init?.method).toBe("DELETE");
    expect(JSON.parse(String(init?.body))).toEqual({ password: "senha" });
  });

  it("refuses a body without a password before calling the back", async () => {
    const response = await DELETE(request({}));

    expect(response.status).toBe(400);
    expect(fetchAsInstitutionMock).not.toHaveBeenCalled();
  });

  it("tells a wrong password apart", async () => {
    fetchAsInstitutionMock.mockResolvedValue(
      Response.json({ code: "invalid_password" }, { status: 400 }),
    );

    const response = await DELETE(request({ password: "errada" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_password" });
  });

  it("answers 401 without a session", async () => {
    fetchAsInstitutionMock.mockResolvedValue(null);

    expect((await DELETE(request({ password: "senha" }))).status).toBe(401);
  });

  it("answers 502 when the back is unreachable", async () => {
    fetchAsInstitutionMock.mockRejectedValue(new Error("ECONNREFUSED"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect((await DELETE(request({ password: "senha" }))).status).toBe(502);
  });
});
