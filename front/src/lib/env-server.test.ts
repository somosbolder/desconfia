import { resetServerEnv, serverEnv } from "./env-server";

const ORIGINAL_KEY = process.env.RESPONSIVEVOICE_API_KEY;

beforeEach(() => {
  resetServerEnv();
});

afterEach(() => {
  if (ORIGINAL_KEY === undefined) {
    delete process.env.RESPONSIVEVOICE_API_KEY;
  } else {
    process.env.RESPONSIVEVOICE_API_KEY = ORIGINAL_KEY;
  }
  resetServerEnv();
});

describe("env-server RESPONSIVEVOICE_API_KEY", () => {
  // `cp .env.example .env` and Compose's `${VAR:-}` both hand the container
  // "", which must mean "no key" (route answers 503), not a ZodError (500).
  it("treats an empty key as unset", () => {
    process.env.RESPONSIVEVOICE_API_KEY = "";

    expect(() => serverEnv.server).not.toThrow();
    expect(serverEnv.server.responsivevoiceApiKey).toBeUndefined();
  });

  it("boots without the key at all", () => {
    delete process.env.RESPONSIVEVOICE_API_KEY;

    expect(() => serverEnv.server).not.toThrow();
    expect(serverEnv.server.responsivevoiceApiKey).toBeUndefined();
  });

  it("keeps a configured key", () => {
    process.env.RESPONSIVEVOICE_API_KEY = "test-key";

    expect(serverEnv.server.responsivevoiceApiKey).toBe("test-key");
  });
});
