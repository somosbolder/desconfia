import { configSchema } from "../../../src/core/config/config.service";

describe("configSchema", () => {
  it("applies development defaults", () => {
    const config = configSchema.parse({
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
    });

    expect(config.BACKEND_PORT).toBe(3001);
    expect(config.APP_ENV).toBe("development");
    expect(config.FRONTEND_URL).toBe("http://localhost:3000");
  });

  it("rejects a missing DATABASE_URL", () => {
    expect(() => configSchema.parse({})).toThrow();
  });

  it("rejects an unknown APP_ENV", () => {
    expect(() =>
      configSchema.parse({
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/desconfia",
        APP_ENV: "homolog",
      }),
    ).toThrow();
  });
});
