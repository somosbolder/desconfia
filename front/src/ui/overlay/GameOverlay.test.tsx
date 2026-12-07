import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { act } from "react";
import { type ActiveRepair, useGameUIStore } from "@/ui/state/game-ui-store";
import GameOverlay from "./GameOverlay";

// The real EventBus drives this suite, so it needs a working EventEmitter.
// The global test-setup mock stubs every emitter method with jest.fn(), which
// would silently swallow every emit. Phaser's emitter is eventemitter3.
jest.mock("phaser", () => ({
  Events: { EventEmitter: jest.requireActual("eventemitter3") },
}));

jest.mock("@/ui/hooks/useEventBridge", () => ({
  useEventBridge: jest.fn(),
}));

jest.mock("@/ui/hooks/useDialogueBridge", () => ({
  useDialogueBridge: () => ({
    emitComplete: jest.fn(),
    emitDismiss: jest.fn(),
  }),
}));

jest.mock("@/ui/hud/TopRightHud", () => ({
  TopRightHud: () => null,
}));

jest.mock("@/ui/pause/PauseMenuHost", () => ({
  PauseMenuHost: () => null,
}));

jest.mock("@/ui/panels/BadgeGalleryPanel", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("@/ui/repairs/RepairHost", () => ({
  RepairHost: () => null,
}));

jest.mock("@/ui/levelTransition/LevelTransitionHost", () => ({
  LevelTransitionHost: () => null,
}));

jest.mock("@/ui/levelResult/LevelResultHost", () => ({
  LevelResultHost: () => null,
}));

jest.mock("@/ui/panels/DialoguePanel", () => ({
  DialoguePanel: () => null,
}));

jest.mock("@/ui/panels/ErrorBoundary", () => ({
  ErrorBoundary: ({ children }: { children: ReactNode }) => children,
}));

jest.mock("@/ui/panels/ToastNotification", () => ({
  ToastNotification: () => <div data-testid="toast-notification" />,
}));

let mockDialogueOpen = false;

jest.mock("@/ui/state/dialogue-store", () => ({
  useDialogueStore: Object.assign(
    (
      selector: (state: {
        dialogueOpen: boolean;
        dialogueQueue: [];
        dequeueDialogue: () => void;
      }) => unknown,
    ) =>
      selector({
        dialogueOpen: mockDialogueOpen,
        dialogueQueue: [],
        dequeueDialogue: () => {},
      }),
    {
      getState: () => ({
        dialogueOpen: mockDialogueOpen,
        dialogueQueue: [],
        dequeueDialogue: () => {},
      }),
    },
  ),
}));

describe("GameOverlay", () => {
  beforeEach(() => {
    mockDialogueOpen = false;
    useGameUIStore.setState({
      gameStarted: false,
      loading: false,
      pauseOpen: false,
      gameOver: false,
      backpackOpen: false,
      badgeGalleryOpen: false,
      introData: null,
      activeRepair: null,
      levelTransition: null,
      levelResult: null,
      cutscene: null,
    });
  });

  it("keeps the game running when it starts", async () => {
    useGameUIStore.setState({ gameStarted: true });

    render(<GameOverlay />);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(useGameUIStore.getState().pauseOpen).toBe(false);
  });

  describe("ESC", () => {
    const press = (key: string) =>
      act(() => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key }));
      });

    beforeEach(() => {
      useGameUIStore.setState({ gameStarted: true });
    });

    it("pauses the game", () => {
      render(<GameOverlay />);
      press("Escape");
      expect(useGameUIStore.getState().pauseOpen).toBe(true);
    });

    it("closes the badge gallery without pausing", () => {
      useGameUIStore.setState({ badgeGalleryOpen: true });
      render(<GameOverlay />);
      press("Escape");
      expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
      expect(useGameUIStore.getState().pauseOpen).toBe(false);
    });

    it("does not pause over a dialogue", () => {
      mockDialogueOpen = true;
      render(<GameOverlay />);
      press("Escape");
      expect(useGameUIStore.getState().pauseOpen).toBe(false);
    });

    it("does not pause over a repair", () => {
      useGameUIStore.setState({ activeRepair: {} as ActiveRepair });
      render(<GameOverlay />);
      press("Escape");
      expect(useGameUIStore.getState().pauseOpen).toBe(false);
    });

    it("leaves TAB to the backpack", () => {
      render(<GameOverlay />);
      press("Tab");
      expect(useGameUIStore.getState().pauseOpen).toBe(false);
    });
  });

  it("does not render ToastNotification when gameStarted is false", () => {
    useGameUIStore.setState({ gameStarted: false });

    render(<GameOverlay />);

    expect(screen.queryByTestId("toast-notification")).toBeNull();
  });

  it("renders ToastNotification when gameStarted is true", () => {
    useGameUIStore.setState({ gameStarted: true });

    render(<GameOverlay />);

    expect(screen.queryByTestId("toast-notification")).toBeDefined();
  });

  it("shows only the intro video while it is up", () => {
    useGameUIStore.setState({
      gameStarted: true,
      cutscene: {
        src: "/assets/videos/intro.mp4",
        muted: false,
        playing: false,
      },
    });

    render(<GameOverlay />);

    expect(screen.getByTestId("cutscene")).toBeInTheDocument();
    expect(screen.queryByTestId("toast-notification")).toBeNull();
  });

  describe("B key", () => {
    const pressB = () =>
      act(() => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "b" }));
      });

    beforeEach(() => {
      useGameUIStore.setState({
        gameStarted: true,
        pauseOpen: false,
        loadBadgeData: async () => {},
      });
    });

    it("opens the gallery when no panel is open", () => {
      render(<GameOverlay />);
      pressB();
      expect(useGameUIStore.getState().badgeGalleryOpen).toBe(true);
    });

    it("closes the open gallery", () => {
      useGameUIStore.setState({ badgeGalleryOpen: true });
      render(<GameOverlay />);
      pressB();
      expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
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
    ])("does not open the gallery over %s", (_name, panel) => {
      useGameUIStore.setState(panel);
      render(<GameOverlay />);
      pressB();
      expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
    });

    it("does not open the gallery over the pause menu", () => {
      useGameUIStore.setState({ pauseOpen: true });
      render(<GameOverlay />);
      pressB();
      expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
    });

    it("does not open the gallery over a dialogue", () => {
      mockDialogueOpen = true;
      render(<GameOverlay />);
      pressB();
      expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
    });
  });
});
