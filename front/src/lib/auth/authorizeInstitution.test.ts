/**
 * @jest-environment node
 */
// next-auth ships ESM that Jest does not transform. The stub keeps the
// CredentialsSignin contract: an Error whose `code` reaches the client.
jest.mock("next-auth", () => ({
  __esModule: true,
  CredentialsSignin: class CredentialsSignin extends Error {
    code = "credentials";
  },
}));

import { authorizeInstitution } from "./authorizeInstitution";

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

const credentials = {
  email: "contato@empresa.exemplo",
  password: "Senha-Da-Empresa-1",
};

function backAnswers(status: number, body: unknown = {}) {
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe("authorizeInstitution", () => {
  it("returns the back's identity and tokens on success", async () => {
    backAnswers(200, {
      accessToken: "access",
      accessTokenExpiresAt: "2026-11-18T20:00:00.000Z",
      refreshToken: "refresh",
      user: {
        id: "user-1",
        email: credentials.email,
        role: "institution",
        institutionSlug: "empresa-a",
        institutionName: "Empresa A",
        termsAccepted: true,
      },
    });

    await expect(authorizeInstitution(credentials)).resolves.toMatchObject({
      backendId: "user-1",
      institutionSlug: "empresa-a",
      accessToken: "access",
      refreshToken: "refresh",
    });
  });

  it("answers a wrong password with null", async () => {
    backAnswers(401, { message: "Invalid email or password" });

    await expect(authorizeInstitution(credentials)).resolves.toBeNull();
  });

  it("tells an unconfirmed e-mail apart", async () => {
    backAnswers(403, { code: "email_not_verified" });

    await expect(authorizeInstitution(credentials)).rejects.toMatchObject({
      code: "email_not_verified",
    });
  });

  it("tells an account waiting for the Bolder's release apart", async () => {
    backAnswers(403, { code: "account_pending_approval" });

    await expect(authorizeInstitution(credentials)).rejects.toMatchObject({
      code: "account_pending_approval",
    });
  });

  it("tells the back's rate limit apart", async () => {
    backAnswers(429);

    await expect(authorizeInstitution(credentials)).rejects.toMatchObject({
      code: "too_many_requests",
    });
  });

  it("answers a back that fails with unavailable", async () => {
    backAnswers(503);

    await expect(authorizeInstitution(credentials)).rejects.toMatchObject({
      code: "unavailable",
    });
  });

  it("answers a back it cannot reach with unavailable", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

    await expect(authorizeInstitution(credentials)).rejects.toMatchObject({
      code: "unavailable",
    });
  });
});
