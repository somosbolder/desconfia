import { addGuestBadge, getGuestBadgeIds } from "./badgesStorage";

const STORAGE_KEY = "gameplate:badges:v1";

beforeEach(() => {
  localStorage.clear();
});

describe("badgesStorage", () => {
  describe("getGuestBadgeIds", () => {
    it("returns empty array when no data exists", () => {
      expect(getGuestBadgeIds("guest-1")).toEqual([]);
    });

    it("returns empty array when guestId does not match", () => {
      addGuestBadge("guest-1", "badge_a");
      expect(getGuestBadgeIds("guest-2")).toEqual([]);
    });

    it("returns badge IDs for matching guestId", () => {
      addGuestBadge("guest-1", "badge_a");
      addGuestBadge("guest-1", "badge_b");
      expect(getGuestBadgeIds("guest-1")).toEqual(["badge_a", "badge_b"]);
    });
  });

  describe("addGuestBadge", () => {
    it("creates a new entry when none exists", () => {
      addGuestBadge("guest-1", "badge_a");
      expect(getGuestBadgeIds("guest-1")).toEqual(["badge_a"]);
    });

    it("appends to existing entry", () => {
      addGuestBadge("guest-1", "badge_a");
      addGuestBadge("guest-1", "badge_b");
      expect(getGuestBadgeIds("guest-1")).toEqual(["badge_a", "badge_b"]);
    });

    it("does not duplicate badges", () => {
      addGuestBadge("guest-1", "badge_a");
      addGuestBadge("guest-1", "badge_a");
      expect(getGuestBadgeIds("guest-1")).toEqual(["badge_a"]);
    });

    it("overwrites when a different guestId is used", () => {
      addGuestBadge("guest-1", "badge_a");
      addGuestBadge("guest-2", "badge_b");
      expect(getGuestBadgeIds("guest-1")).toEqual([]);
      expect(getGuestBadgeIds("guest-2")).toEqual(["badge_b"]);
    });
  });

  describe("schema version", () => {
    it("ignores data with wrong version", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 99, guestId: "g1", badgeIds: ["x"] }),
      );
      expect(getGuestBadgeIds("g1")).toEqual([]);
    });

    it("ignores malformed JSON", () => {
      localStorage.setItem(STORAGE_KEY, "not-json");
      expect(getGuestBadgeIds("g1")).toEqual([]);
    });
  });
});
