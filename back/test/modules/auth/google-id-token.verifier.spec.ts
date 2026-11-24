import type { ConfigService } from "../../../src/core/config/config.service";
import { GoogleIdTokenVerifier } from "../../../src/modules/auth/services/google-id-token.verifier";

describe("GoogleIdTokenVerifier", () => {
  it("is off and accepts no token without GOOGLE_CLIENT_ID", async () => {
    const verifier = new GoogleIdTokenVerifier({
      googleClientId: undefined,
    } as ConfigService);

    expect(verifier.isConfigured).toBe(false);
    await expect(verifier.verify("qualquer-token")).resolves.toBeNull();
  });

  it("is on with GOOGLE_CLIENT_ID", () => {
    const verifier = new GoogleIdTokenVerifier({
      googleClientId: "cliente.apps.googleusercontent.com",
    } as ConfigService);

    expect(verifier.isConfigured).toBe(true);
  });
});
