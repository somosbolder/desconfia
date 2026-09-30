import { GameEventType } from "@/game/types/AnalyticsTypes";
import { createGamePersistence } from "./gamePersistence";

const mockFetchBadges = jest.fn();
const mockFetchUserBadges = jest.fn();
const mockUnlockBadgeOnServer = jest.fn();
const mockAddGuestBadge = jest.fn();
const mockGetGuestBadgeIds = jest.fn();
const mockGetUserCollectibles = jest.fn();
const mockSaveUserCollectibles = jest.fn();
const mockSendGameEvent = jest.fn();

jest.mock("@/lib/badgesApi", () => ({
  fetchBadges: (...args: unknown[]) => mockFetchBadges(...args),
  fetchUserBadges: (...args: unknown[]) => mockFetchUserBadges(...args),
  unlockBadgeOnServer: (...args: unknown[]) => mockUnlockBadgeOnServer(...args),
}));

jest.mock("@/lib/badgesStorage", () => ({
  addGuestBadge: (...args: unknown[]) => mockAddGuestBadge(...args),
  getGuestBadgeIds: (...args: unknown[]) => mockGetGuestBadgeIds(...args),
}));

jest.mock("@/lib/collectiblesApi", () => ({
  getUserCollectibles: (...args: unknown[]) => mockGetUserCollectibles(...args),
  saveUserCollectibles: (...args: unknown[]) =>
    mockSaveUserCollectibles(...args),
}));

jest.mock("@/lib/analyticsApi", () => ({
  sendGameEvent: (...args: unknown[]) => mockSendGameEvent(...args),
}));

describe("createGamePersistence", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetchBadges.mockReset();
    mockFetchUserBadges.mockReset();
    mockUnlockBadgeOnServer.mockReset();
    mockAddGuestBadge.mockReset();
    mockGetGuestBadgeIds.mockReset();
    mockGetUserCollectibles.mockReset();
    mockSaveUserCollectibles.mockReset();
    mockSendGameEvent.mockReset();
  });

  it("uses local persistence in guest mode", async () => {
    mockFetchBadges.mockResolvedValueOnce([{ id: "b1" }]);
    mockGetGuestBadgeIds.mockReturnValueOnce(["b1"]);

    const persistence = createGamePersistence({
      mode: "guest",
      actorId: "guest-1",
    });

    await persistence.getBadgeCatalog();
    await persistence.getUnlockedBadgeIds();
    await persistence.unlockBadge("badge-1");
    await persistence.saveCollectibles("level_01", [
      {
        collectibleId: "clue_1",
        collectibleType: "COLLECTIBLE",
      },
    ]);

    const collectibles = await persistence.loadCollectibles("level_01");

    expect(mockFetchBadges).toHaveBeenCalledWith({ source: "guest" });
    expect(mockGetGuestBadgeIds).toHaveBeenCalledWith("guest-1");
    expect(mockAddGuestBadge).toHaveBeenCalledWith("guest-1", "badge-1");
    expect(collectibles).toEqual([
      {
        collectibleId: "clue_1",
        collectibleType: "COLLECTIBLE",
      },
    ]);

    expect(mockSaveUserCollectibles).not.toHaveBeenCalled();
    expect(mockGetUserCollectibles).not.toHaveBeenCalled();
    expect(mockSendGameEvent).not.toHaveBeenCalled();
  });

  it("uses server persistence in auth mode", async () => {
    mockFetchBadges.mockResolvedValueOnce([{ id: "b-auth" }]);
    mockFetchUserBadges.mockResolvedValueOnce([{ badgeId: "b-auth" }]);
    mockGetUserCollectibles.mockResolvedValueOnce([
      {
        collectibleId: "villain_1",
        collectibleType: "CLUE_VILLAIN",
      },
    ]);

    const persistence = createGamePersistence({
      mode: "auth",
      actorId: "user-1",
    });

    await persistence.getBadgeCatalog();
    const unlocked = await persistence.getUnlockedBadgeIds();
    await persistence.unlockBadge("badge-auth");
    const collectibles = await persistence.loadCollectibles("level_01");

    await persistence.saveCollectibles("level_01", [
      {
        collectibleId: "villain_1",
        collectibleType: "COLLECTIBLE",
      },
    ]);

    await persistence.sendBadgeEarnedEvent({
      badgeId: "badge-auth",
      badgeName: "Auth Badge",
    });

    expect(unlocked).toEqual(["b-auth"]);
    expect(collectibles).toEqual([
      {
        collectibleId: "villain_1",
        collectibleType: "CLUE_VILLAIN",
      },
    ]);

    expect(mockFetchBadges).toHaveBeenCalledWith({ source: "auth" });
    expect(mockFetchUserBadges).toHaveBeenCalledTimes(1);
    expect(mockUnlockBadgeOnServer).toHaveBeenCalledWith("badge-auth");
    expect(mockGetUserCollectibles).toHaveBeenCalledWith("user-1", {
      levelId: "level_01",
    });
    expect(mockSaveUserCollectibles).toHaveBeenCalledWith("user-1", [
      {
        collectibleId: "villain_1",
        collectibleType: "COLLECTIBLE",
        levelId: "level_01",
      },
    ]);
    expect(mockSendGameEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        type: GameEventType.BADGE_EARNED,
      }),
    );
  });
});
