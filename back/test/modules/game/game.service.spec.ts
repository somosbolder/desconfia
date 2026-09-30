import { EventEmitter2 } from "@nestjs/event-emitter";
import { Test } from "@nestjs/testing";
import { PinoLogger } from "nestjs-pino";
import { GameService } from "../../../src/modules/game/game.service";
import { GameEventType } from "../../../src/shared/events/game-events";

const mockPinoLogger = {
  info: () => {},
  error: () => {},
  warn: () => {},
  debug: () => {},
  trace: () => {},
  fatal: () => {},
  setContext: () => {},
  assign: () => {},
};

describe("GameService", () => {
  let service: GameService;
  let emit: jest.Mock;

  beforeEach(async () => {
    emit = jest.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        GameService,
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
        {
          provide: EventEmitter2,
          useValue: { emit },
        },
      ],
    }).compile();

    service = moduleRef.get<GameService>(GameService);
  });

  describe("processEvent", () => {
    it("should accept a level.completed event", async () => {
      const levelPayload = {
        type: "level.completed",
        timestamp: new Date(),
        metadata: {
          levelId: "level_01",
        },
      };

      await expect(service.processEvent(levelPayload)).resolves.toBeUndefined();
    });

    it("keeps payload.userId when the x-guest-id header is missing", async () => {
      // session.end is sent via navigator.sendBeacon, which cannot set headers.
      await service.processEvent({
        type: GameEventType.SESSION_END,
        userId: "guest-123",
        timestamp: new Date(),
      });

      expect(emit).toHaveBeenCalledWith(
        "game.event",
        expect.objectContaining({ userId: "guest-123" }),
      );
    });

    it("prefers the x-guest-id header over payload.userId", async () => {
      await service.processEvent(
        {
          type: GameEventType.LEVEL_STARTED,
          userId: "payload-id",
          timestamp: new Date(),
        },
        "header-id",
      );

      expect(emit).toHaveBeenCalledWith(
        "game.event",
        expect.objectContaining({ userId: "header-id" }),
      );
    });

    it("falls back to a random UUID without header or payload.userId", async () => {
      await service.processEvent({
        type: GameEventType.GAME_STARTED,
        timestamp: new Date(),
      });

      const [, event] = emit.mock.calls.find(([name]) => name === "game.event");
      expect(event.userId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it("ignores an empty x-guest-id header", async () => {
      await service.processEvent(
        {
          type: GameEventType.SESSION_END,
          userId: "guest-123",
          timestamp: new Date(),
        },
        "",
      );

      expect(emit).toHaveBeenCalledWith(
        "game.event",
        expect.objectContaining({ userId: "guest-123" }),
      );
    });
  });
});
