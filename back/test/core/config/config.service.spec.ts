import {
  ConfigService,
  configSchema,
} from "../../../src/core/config/config.service";

const INVITE_SECRET = "invite-cookie-secret-with-32-chars!";

describe("configSchema", () => {
  it("rejects an INVITE_COOKIE_SECRET shorter than 32 characters", () => {
    expect(() =>
      configSchema.parse({
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
        JWT_SECRET: "secret",
        INVITE_COOKIE_SECRET: "short",
      }),
    ).toThrow();
  });

  it("applies development defaults", () => {
    const config = configSchema.parse({
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
      JWT_SECRET: "secret",
      INVITE_COOKIE_SECRET: INVITE_SECRET,
    });

    expect(config.BACKEND_PORT).toBe(3001);
    expect(config.APP_ENV).toBe("development");
    expect(config.FRONTEND_URL).toBe("http://localhost:3000");
    expect(config.JWT_EXPIRATION).toBe("8h");
    expect(config.JWT_ISSUER).toBe("desconfia");
  });

  it("rejects a missing JWT_SECRET", () => {
    expect(() =>
      configSchema.parse({
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
      }),
    ).toThrow();
  });

  it("rejects a missing DATABASE_URL", () => {
    expect(() => configSchema.parse({})).toThrow();
  });

  it("rejects an unknown APP_ENV", () => {
    expect(() =>
      configSchema.parse({
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
        JWT_SECRET: "secret",
        APP_ENV: "homolog",
      }),
    ).toThrow();
  });

  it("leaves SMTP unset by default, so the mock e-mail service runs", () => {
    const config = configSchema.parse({
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
      JWT_SECRET: "secret",
      INVITE_COOKIE_SECRET: INVITE_SECRET,
      SMTP_HOST: "",
      SMTP_USER: "",
      SMTP_PASSWORD: "",
    });

    expect(config.SMTP_HOST).toBeUndefined();
    expect(config.SMTP_PORT).toBe(587);
    expect(config.PASSWORD_RESET_EXPIRATION_MINUTES).toBe(30);
    expect(config.EMAIL_VERIFICATION_EXPIRATION_MINUTES).toBe(1440);
    expect(config.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("rejects an SMTP user without a password", () => {
    expect(() =>
      configSchema.parse({
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
        JWT_SECRET: "secret",
        SMTP_HOST: "smtp.empresa.exemplo",
        SMTP_USER: "contato@empresa.exemplo",
      }),
    ).toThrow();
  });

  it("defaults the events rate limit and the trusted proxies", () => {
    const config = configSchema.parse({
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
      JWT_SECRET: "secret",
      INVITE_COOKIE_SECRET: INVITE_SECRET,
    });

    expect(config.EVENTS_RATE_LIMIT_PER_IP).toBe(120);
    expect(config.EVENTS_RATE_LIMIT_PER_SESSION).toBe(60);
    expect(config.EVENTS_RATE_LIMIT_WINDOW_MS).toBe(60000);
    expect(config.TRUST_PROXY).toBe("loopback,linklocal,uniquelocal");
  });

  it("rejects a rate limit that is not a positive integer", () => {
    expect(() =>
      configSchema.parse({
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
        JWT_SECRET: "secret",
        EVENTS_RATE_LIMIT_PER_IP: "0",
      }),
    ).toThrow();
  });
});

describe("ConfigService.trustProxy", () => {
  const previous = process.env.TRUST_PROXY;

  afterEach(() => {
    if (previous === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous;
  });

  it("reads a hop count as a number", () => {
    process.env.TRUST_PROXY = "2";
    expect(new ConfigService().trustProxy).toBe(2);
  });

  it("keeps a list of ranges as a string", () => {
    process.env.TRUST_PROXY = "loopback, 10.0.0.0/8";
    expect(new ConfigService().trustProxy).toBe("loopback, 10.0.0.0/8");
  });
});
