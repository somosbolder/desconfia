import { createGamePersistence } from "./gamePersistence";

const mockAddGuestBadge = jest.fn();
const mockGetGuestBadgeIds = jest.fn();

jest.mock("@/lib/badgeCatalog", () => ({
  BADGE_CATALOG: [{ id: "b1" }],
}));

jest.mock("@/lib/badgesStorage", () => ({
  addGuestBadge: (...args: unknown[]) => mockAddGuestBadge(...args),
  getGuestBadgeIds: (...args: unknown[]) => mockGetGuestBadgeIds(...args),
}));

describe("createGamePersistence", () => {
  beforeEach(() => {
    localStorage.clear();
    mockAddGuestBadge.mockReset();
    mockGetGuestBadgeIds.mockReset();
  });

  it("keeps badges, scores and collectibles in local storage", async () => {
    mockGetGuestBadgeIds.mockReturnValueOnce(["b1"]);

    const persistence = createGamePersistence({
      actorId: "guest-1",
    });

    const catalog = await persistence.getBadgeCatalog();
    await persistence.getUnlockedBadgeIds();
    await persistence.unlockBadge("badge-1");
    await persistence.saveScore({
      levelId: "level_01",
      totalQuarters: 4,
      totalStars: 1,
      rating: "C",
      floors: [],
      collectedCollectibles: [
        {
          collectibleId: "clue_1",
          collectibleType: "CLUE_VILLAIN",
          levelId: "level_01",
        },
      ],
    });

    const collectibles = await persistence.loadCollectibles("level_01");

    expect(catalog).toEqual([{ id: "b1" }]);
    expect(mockGetGuestBadgeIds).toHaveBeenCalledWith("guest-1");
    expect(mockAddGuestBadge).toHaveBeenCalledWith("guest-1", "badge-1");
    expect(collectibles).toEqual([
      {
        collectibleId: "clue_1",
        collectibleType: "CLUE_VILLAIN",
      },
    ]);
  });

  // Players keep their local progress only while this key and shape hold.
  it("writes guest data under the v1 storage key", async () => {
    const persistence = createGamePersistence({ actorId: "guest-1" });

    await persistence.saveProgress({
      currentLevel: 2,
      totalStars: 3,
      completedLevels: {},
      clues: {},
    });

    const raw = localStorage.getItem("desconfia:guest:persistence:v1");
    expect(raw).not.toBeNull();
    const store = JSON.parse(raw as string);
    expect(store.version).toBe(1);
    expect(store.guests["guest-1"].progression).toEqual(
      expect.objectContaining({ currentLevel: 2, totalStars: 3 }),
    );
  });

  it("keeps the AI tokens a level ended with", async () => {
    const persistence = createGamePersistence({ actorId: "guest-1" });
    const aiTokens = {
      level_01: {
        version: 1 as const,
        balance: 3,
        collected: 6,
        spent: 3,
        completedAt: "2026-11-27T00:00:00.000Z",
      },
    };

    await persistence.saveProgress({
      currentLevel: 2,
      totalStars: 3,
      completedLevels: {},
      clues: {},
      aiTokens,
    });

    expect((await persistence.loadProgress())?.aiTokens).toEqual(aiTokens);
  });
});
