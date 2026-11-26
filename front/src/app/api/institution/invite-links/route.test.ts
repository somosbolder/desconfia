/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";
import { DELETE } from "./[id]/route";
import { GET, POST } from "./route";

jest.mock("@/lib/institution/backend", () => ({
  fetchAsInstitution: jest.fn(),
}));

const fetchAsInstitutionMock = jest.mocked(fetchAsInstitution);
const LINK_ID = "3f2b8c1d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

function post(body: unknown): NextRequest {
  return new NextRequest("http://localhost:3000/api/institution/invite-links", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function remove(id: string) {
  return DELETE(new Request("http://localhost:3000"), {
    params: Promise.resolve({ id }),
  });
}

beforeEach(() => fetchAsInstitutionMock.mockReset());

describe("GET /api/institution/invite-links", () => {
  it("returns the links from the back", async () => {
    const links = [
      { id: LINK_ID, groupName: "Equipe 1", groupSlug: "equipe-1" },
    ];
    fetchAsInstitutionMock.mockResolvedValue(Response.json(links));

    const response = await GET();

    expect(fetchAsInstitutionMock).toHaveBeenCalledWith("/invite-links");
    expect(await response.json()).toEqual(links);
  });

  it("answers 401 without a session", async () => {
    fetchAsInstitutionMock.mockResolvedValue(null);

    expect((await GET()).status).toBe(401);
  });

  it("answers 502 when the back is unreachable", async () => {
    fetchAsInstitutionMock.mockRejectedValue(new Error("ECONNREFUSED"));
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect((await GET()).status).toBe(502);
  });
});

describe("POST /api/institution/invite-links", () => {
  it("sends only the trimmed group name", async () => {
    fetchAsInstitutionMock.mockResolvedValue(
      Response.json({ id: LINK_ID }, { status: 201 }),
    );

    const response = await POST(
      post({ groupName: " Equipe 1 ", institutionSlug: "empresa-b" }),
    );

    expect(response.status).toBe(201);
    const [path, init] = fetchAsInstitutionMock.mock.calls[0];
    expect(path).toBe("/invite-links");
    expect(JSON.parse(String(init?.body))).toEqual({ groupName: "Equipe 1" });
  });

  it("refuses an empty name before calling the back", async () => {
    const response = await POST(post({ groupName: "  " }));

    expect(response.status).toBe(400);
    expect(fetchAsInstitutionMock).not.toHaveBeenCalled();
  });

  it.each([
    [409, "group_exists"],
    [400, "invalid_group_name"],
  ])("passes on a %i with %s", async (status, code) => {
    fetchAsInstitutionMock.mockResolvedValue(
      Response.json({ code }, { status }),
    );

    const response = await POST(post({ groupName: "Equipe" }));

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: code });
  });

  it("answers invalid to a name the back finds too long", async () => {
    fetchAsInstitutionMock.mockResolvedValue(
      Response.json(
        {
          message: "Invalid invite link",
          issues: [{ path: "groupName", code: "too_big" }],
        },
        { status: 400 },
      ),
    );

    const response = await POST(post({ groupName: "a".repeat(65) }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid" });
  });
});

describe("DELETE /api/institution/invite-links/:id", () => {
  it("deletes the link on the back", async () => {
    fetchAsInstitutionMock.mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const response = await remove(LINK_ID);

    expect(response.status).toBe(204);
    const [path, init] = fetchAsInstitutionMock.mock.calls[0];
    expect(path).toBe(`/invite-links/${LINK_ID}`);
    expect(init?.method).toBe("DELETE");
  });

  it("answers 404 to an id that is not a uuid, without calling the back", async () => {
    expect((await remove("../auth/institution/me")).status).toBe(404);
    expect(fetchAsInstitutionMock).not.toHaveBeenCalled();
  });

  it("passes on the 404 of a link of another institution", async () => {
    fetchAsInstitutionMock.mockResolvedValue(
      Response.json({}, { status: 404 }),
    );

    expect((await remove(LINK_ID)).status).toBe(404);
  });
});
