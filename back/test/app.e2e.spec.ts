import type { INestApplication } from "@nestjs/common";
import { createTestApp } from "./test-app";

describe("App (e2e)", () => {
  let app: INestApplication;
  let url: string;

  beforeAll(async () => {
    ({ app, url } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /api/v1/health responds ok", async () => {
    const response = await fetch(`${url}/api/v1/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });
});
