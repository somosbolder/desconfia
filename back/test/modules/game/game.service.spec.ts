import { EventEmitter2 } from "@nestjs/event-emitter";
import { Test } from "@nestjs/testing";
import { PinoLogger } from "nestjs-pino";
import { GameService } from "../../../src/modules/game/game.service";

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

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        GameService,
        {
          provide: PinoLogger,
          useValue: mockPinoLogger,
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: () => {},
          },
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
  });
});
