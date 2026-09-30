import { cleanup, render } from "@testing-library/react";
import { act, StrictMode } from "react";
import { FeatureFlagProvider } from "../lib/posthog/FeatureFlagContext";
import PhaserGame from "./PhaserGame";

// Each mount registers window listeners that only go away on unmount, so
// every test starts from an empty tree.
afterEach(cleanup);

const destroyGame = jest.fn();
const mockStartGame = jest.fn(() => ({
  destroy: destroyGame,
  canvas: null,
  scale: { on: () => {}, off: () => {} },
  sound: {},
}));

const destroyAudioManager = jest.fn();
jest.mock("../game/audio", () => ({
  __esModule: true,
  AudioManager: { destroy: () => destroyAudioManager() },
}));

jest.mock("../game/main", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockStartGame(...(args as [])),
}));

jest.mock("@/ui/overlay/GameOverlay", () => ({
  __esModule: true,
  default: () => null,
}));

// The game only boots once the PostHog bootstrap has settled, which is what
// FeatureFlagProvider signals.
function ReadyPhaserGame() {
  return (
    <FeatureFlagProvider>
      <PhaserGame />
    </FeatureFlagProvider>
  );
}

describe("PhaserGame", () => {
  it("waits for the PostHog bootstrap before booting the game", async () => {
    mockStartGame.mockClear();

    const { container } = render(<PhaserGame />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockStartGame).not.toHaveBeenCalled();
    expect(container.querySelector("#game-container")).not.toBeNull();
  });

  it("boots the game as a guest without a PostHog distinct id", async () => {
    mockStartGame.mockClear();

    render(<ReadyPhaserGame />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockStartGame).toHaveBeenCalledTimes(1);
    expect(mockStartGame).toHaveBeenCalledWith(
      "game-container",
      expect.any(String),
      true,
    );
  });

  it("renders without crashing", async () => {
    const { container } = render(<ReadyPhaserGame />);
    await act(async () => {
      // Flush the dynamic import + state update.
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(container).toBeDefined();
  });

  it("renders a game container div", async () => {
    const { container } = render(<ReadyPhaserGame />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const gameContainer = container.querySelector("#game-container");
    expect(gameContainer).toBeDefined();
  });

  it("applies correct styles to container", async () => {
    const { container } = render(<ReadyPhaserGame />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const gameContainer = container.querySelector(
      "#game-container",
    ) as HTMLElement;

    expect(gameContainer).toBeDefined();
    if (gameContainer) {
      expect(gameContainer.style.width).toBe("100%");
      expect(gameContainer.style.height).toBe("100vh");
      expect(gameContainer.style.overflow).toBe("hidden");
    }
  });

  it("destroys the game and silences the audio singleton on unmount", async () => {
    destroyGame.mockClear();
    destroyAudioManager.mockClear();

    const { unmount } = render(<ReadyPhaserGame />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    unmount();

    expect(destroyGame).toHaveBeenCalledTimes(1);
    expect(destroyGame).toHaveBeenCalledWith(true);
    expect(destroyAudioManager).toHaveBeenCalledTimes(1);
  });

  // StrictMode is Next's dev default. It mounts, tears down and remounts
  // every effect, and the teardown lands while the game's dynamic import is
  // still in flight. That is when an instance could escape its owner and
  // keep running behind a detached canvas.
  it("leaves no game running after a StrictMode mount cycle", async () => {
    mockStartGame.mockClear();
    destroyGame.mockClear();

    const { unmount } = render(
      <StrictMode>
        <ReadyPhaserGame />
      </StrictMode>,
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    unmount();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockStartGame).toHaveBeenCalledTimes(1);
    expect(destroyGame).toHaveBeenCalledTimes(1);
  });

  it("removes every phaser-loading listener it adds under StrictMode", async () => {
    const loadingEvents = (calls: unknown[][]) =>
      calls
        .map(([type]) => type)
        .filter(
          (type): type is string =>
            typeof type === "string" && type.startsWith("phaser-loading-"),
        );
    const addSpy = jest.spyOn(window, "addEventListener");
    const removeSpy = jest.spyOn(window, "removeEventListener");

    try {
      const { unmount } = render(
        <StrictMode>
          <ReadyPhaserGame />
        </StrictMode>,
      );
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });
      unmount();

      const added = loadingEvents(addSpy.mock.calls);
      const removed = loadingEvents(removeSpy.mock.calls);
      expect(added.length).toBeGreaterThan(0);
      expect(removed.sort()).toEqual(added.sort());
    } finally {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });
});
