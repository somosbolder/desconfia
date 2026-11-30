/**
 * @jest-environment node
 */
import { backendSessionFromGoogle } from "./backendSession";

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.spyOn(console, "error").mockImplementation(() => {});
});

const session = {
  accessToken: "access-token",
  accessTokenExpiresAt: "2026-11-17T20:00:00.000Z",
  refreshToken: "refresh-token",
  user: {
    id: "user-1",
    email: "contato@empresa.exemplo",
    role: "institution",
    institutionSlug: null,
    institutionName: null,
    termsAccepted: false,
  },
};

describe("backendSessionFromGoogle", () => {
  it("sends only Google's ID token and keeps the back's session on the user", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(session), { status: 200 }),
    );
    const user: Record<string, unknown> = { id: "google-sub" };

    await expect(backendSessionFromGoogle(user, "id-token")).resolves.toBe(
      true,
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/auth\/google\/login$/);
    expect(JSON.parse(init.body)).toEqual({ idToken: "id-token" });
    expect(user).toMatchObject({
      id: "user-1",
      backendId: "user-1",
      backendRole: "institution",
      institutionSlug: null,
      termsAccepted: false,
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
  });

  it("sends an e-mail that belongs to a player back to the login page", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 409 }));

    await expect(backendSessionFromGoogle({}, "id-token")).resolves.toBe(
      "/login?error=email_in_use",
    );
  });

  it("sends an account waiting for the Bolder's release back to the login page", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: "account_pending_approval" }), {
        status: 403,
      }),
    );

    await expect(backendSessionFromGoogle({}, "id-token")).resolves.toBe(
      "/login?error=account_pending_approval",
    );
  });

  it.each([
    [401, "an invalid token"],
    [403, "a refusal without a known code"],
    [503, "Google login turned off in the back"],
  ])("refuses the login on %s, %s", async (status) => {
    fetchMock.mockResolvedValue(new Response("{}", { status }));

    await expect(backendSessionFromGoogle({}, "id-token")).resolves.toBe(false);
  });

  it("refuses without an ID token and without calling the back", async () => {
    await expect(backendSessionFromGoogle({}, undefined)).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses when the back is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

    await expect(backendSessionFromGoogle({}, "id-token")).resolves.toBe(false);
  });
});
