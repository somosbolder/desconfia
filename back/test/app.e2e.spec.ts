import type { INestApplication } from "@nestjs/common";
import { Test, type TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { AppModule } from "../src/app.module";
import { DatabaseModule } from "../src/core/database/database.module";
import { GameEvent } from "../src/modules/analytics/game-event.entity";
import { Badge } from "../src/modules/badges/badge.entity";

class MockDatabaseModule {}

describe("AppController (e2e)", () => {
  let app: INestApplication;

  const repo = {
    find: async () => [],
    create: (dto: unknown) => dto,
    save: jest.fn(async (entity: unknown) => entity),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule({ module: MockDatabaseModule })
      .overrideProvider(getRepositoryToken(GameEvent))
      .useValue(repo)
      .overrideProvider(getRepositoryToken(Badge))
      .useValue(repo)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix("api/v1");
    await app.listen(0);
  });

  it("/api/v1/health (GET)", async () => {
    const url = await app.getUrl();
    const response = await fetch(`${url}/api/v1/health`);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ status: "ok" });
  });

  it("/api/v1/events (POST) keeps the guest id sent without x-guest-id", async () => {
    // navigator.sendBeacon sends session.end without custom headers.
    repo.save.mockClear();
    const url = await app.getUrl();
    const response = await fetch(`${url}/api/v1/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "session.end",
        userId: "guest-123",
        timestamp: new Date().toISOString(),
      }),
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ success: true });
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ type: "session.end", userId: "guest-123" }),
    );
  });

  afterAll(async () => {
    await app.close();
  });
});
