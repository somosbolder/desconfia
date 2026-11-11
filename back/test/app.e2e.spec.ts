import type { INestApplication } from "@nestjs/common";
import { Test, type TestingModule } from "@nestjs/testing";
import { AppModule } from "../src/app.module";
import { DatabaseModule } from "../src/core/database/database.module";

class MockDatabaseModule {}

describe("App (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule({ module: MockDatabaseModule })
      .compile();

    app = moduleFixture.createNestApplication({ logger: false });
    app.setGlobalPrefix("api/v1");
    await app.listen(0);
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /api/v1/health responds ok", async () => {
    const url = await app.getUrl();
    const response = await fetch(`${url}/api/v1/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });
});
