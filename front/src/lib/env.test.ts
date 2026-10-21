const ORIGINAL_ENV = { ...process.env };

// env.ts parses process.env when it loads, so each test loads a fresh copy.
function loadEnv(): typeof import("./env").env {
  jest.resetModules();
  return require("./env").env;
}

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("env client", () => {
  // The CD passes NEXT_PUBLIC_* as Docker build args. An unset GitHub variable
  // arrives as "", which must fall back to the default, not break `next build`.
  it("treats empty variables as unset", () => {
    process.env.NEXT_PUBLIC_ENV = "";
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "";
    process.env.NEXT_PUBLIC_POSTHOG_HOST = "";

    const env = loadEnv();

    expect(env.client.env).toBe("production");
    expect(env.client.posthogKey).toBeUndefined();
    expect(env.client.posthogHost).toBe("https://us.i.posthog.com");
  });

  it("keeps configured variables", () => {
    process.env.NEXT_PUBLIC_ENV = "staging";
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test";
    process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://eu.i.posthog.com";

    const env = loadEnv();

    expect(env.client.env).toBe("staging");
    expect(env.client.posthogKey).toBe("phc_test");
    expect(env.client.posthogHost).toBe("https://eu.i.posthog.com");
  });

  it("still rejects an invalid host", () => {
    process.env.NEXT_PUBLIC_POSTHOG_HOST = "not-a-url";

    expect(() => loadEnv()).toThrow();
  });
});
