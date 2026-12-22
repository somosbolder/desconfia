import type { ActiveRepair } from "@/ui/state/game-ui-store";

import { pauseAllowed } from "./pauseRules";

const PLAYING = {
  gameStarted: true,
  loading: false,
  introData: null,
  activeRepair: null,
  levelTransition: null,
  levelResult: null,
  gameOver: false,
  backpackOpen: false,
  badgeGalleryOpen: false,
  levelChoiceOpen: false,
  creditsOpen: false,
};

describe("pauseAllowed", () => {
  it("allows the pause while Marli plays", () => {
    expect(pauseAllowed(PLAYING, false)).toBe(true);
  });

  it("waits for the level to start", () => {
    expect(pauseAllowed({ ...PLAYING, gameStarted: false }, false)).toBe(false);
  });

  it("waits for the loading screen to go away", () => {
    expect(pauseAllowed({ ...PLAYING, loading: true }, false)).toBe(false);
  });

  it("waits for a dialogue to end", () => {
    expect(pauseAllowed(PLAYING, true)).toBe(false);
  });

  it.each([
    ["a repair", { activeRepair: {} as ActiveRepair }],
    [
      "the AI terminal",
      { levelTransition: { targetLevelId: "x", chat: null } },
    ],
    [
      "the level result",
      { levelResult: { stars: 0, maxStars: 4, rubrics: [] } },
    ],
    ["the Game Over", { gameOver: true }],
    ["the backpack", { backpackOpen: true }],
    ["the badge gallery", { badgeGalleryOpen: true }],
    ["the level choice", { levelChoiceOpen: true }],
    ["the credits", { creditsOpen: true }],
  ])("does not open over %s", (_name, panel) => {
    expect(pauseAllowed({ ...PLAYING, ...panel }, false)).toBe(false);
  });
});
