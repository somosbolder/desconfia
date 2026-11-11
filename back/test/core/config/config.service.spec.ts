import { configSchema } from "../../../src/core/config/config.service";

describe("configSchema", () => {
  it("applies development defaults", () => {
    const config = configSchema.parse({
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
      JWT_SECRET: "secret",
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
});
