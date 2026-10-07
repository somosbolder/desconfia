import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { BadgeConfig } from "@/game/types/BadgeTypes";
import { useGameUIStore } from "../state/game-ui-store";
import BadgeGalleryPanel from "./BadgeGalleryPanel";

const MOCK_BADGES: BadgeConfig[] = [
  {
    id: "badge_first",
    name: "Primeira",
    description: "Descrição da primeira.",
    stat_required: "objects_inspected",
    condition: ">=",
    goal_value: 10,
    icon_key: "badge_first",
  },
  {
    id: "badge_second",
    name: "Segunda",
    description: "Descrição da segunda.",
    stat_required: "stat_second",
    condition: ">=",
    goal_value: 1,
    icon_key: "badge_second",
  },
  {
    id: "badge_third",
    name: "Terceira",
    description: "Descrição da terceira.",
    stat_required: "stat_third",
    condition: "==",
    goal_value: 1,
    icon_key: "badge_third",
  },
];

function resetStore() {
  useGameUIStore.setState({
    badgeGalleryOpen: false,
    badges: [],
    unlockedBadgeIds: [],
    badgeError: null,
  });
}

beforeEach(() => {
  resetStore();
  jest.clearAllMocks();
});

describe("BadgeGalleryPanel", () => {
  it("returns null when closed", () => {
    const { container } = render(<BadgeGalleryPanel />);
    expect(container.innerHTML).toBe("");
  });

  it("renders badges from store when open", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: MOCK_BADGES,
        unlockedBadgeIds: ["badge_first"],
      });
    });

    render(<BadgeGalleryPanel />);

    expect(screen.getByText("Primeira")).toBeDefined();
    expect(screen.getByText("Segunda")).toBeDefined();
    expect(screen.getByText("Terceira")).toBeDefined();
  });

  it("shows earned badge icon and locked badge question mark", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: MOCK_BADGES,
        unlockedBadgeIds: ["badge_first"],
      });
    });

    const { container } = render(<BadgeGalleryPanel />);

    const images = container.querySelectorAll("img");
    expect(images.length).toBe(1);
    expect(images[0].getAttribute("src")).toContain("badge_first");

    const questionMarks = screen.getAllByText("?");
    expect(questionMarks.length).toBe(2);
  });

  it("calls setBadgeGalleryOpen(false) on close button click", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: MOCK_BADGES,
        unlockedBadgeIds: [],
      });
    });

    render(<BadgeGalleryPanel />);

    act(() => {
      fireEvent.click(screen.getByLabelText("Fechar galeria"));
    });

    expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
  });

  it("shows gallery title", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: MOCK_BADGES,
        unlockedBadgeIds: [],
      });
    });

    render(<BadgeGalleryPanel />);
    expect(screen.getByText("Galeria de Conquistas")).toBeDefined();
  });

  it("renders empty grid when no badges in store", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: [],
        unlockedBadgeIds: [],
      });
    });

    const { container } = render(<BadgeGalleryPanel />);
    expect(screen.getByText("Galeria de Conquistas")).toBeDefined();
    expect(container.querySelectorAll("img").length).toBe(0);
  });

  it("shows error message when badgeError is set", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: [],
        unlockedBadgeIds: [],
        badgeError: "Nao foi possivel carregar as conquistas.",
      });
    });

    render(<BadgeGalleryPanel />);
    expect(
      screen.getByText("Nao foi possivel carregar as conquistas."),
    ).toBeDefined();
    expect(screen.getByText("Tentar novamente")).toBeDefined();
  });

  it("hides error when gallery closes", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: [],
        unlockedBadgeIds: [],
        badgeError: "some error",
      });
    });

    const { rerender } = render(<BadgeGalleryPanel />);
    expect(screen.getByText("some error")).toBeDefined();

    act(() => {
      useGameUIStore.getState().setBadgeGalleryOpen(false);
    });
    rerender(<BadgeGalleryPanel />);
    expect(screen.queryByText("some error")).toBeNull();
  });

  it("addUnlockedBadge updates store and triggers re-render", async () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: MOCK_BADGES,
        unlockedBadgeIds: [],
      });
    });

    const { rerender } = render(<BadgeGalleryPanel />);
    expect(screen.getAllByText("?").length).toBe(3);

    act(() => {
      useGameUIStore.getState().addUnlockedBadge("badge_first");
    });

    rerender(<BadgeGalleryPanel />);

    await waitFor(() => {
      expect(screen.getAllByText("?").length).toBe(2);
    });
  });

  it("addUnlockedBadge does not duplicate existing badge", () => {
    act(() => {
      useGameUIStore.setState({
        badgeGalleryOpen: true,
        badges: MOCK_BADGES,
        unlockedBadgeIds: ["badge_first"],
      });
    });

    act(() => {
      useGameUIStore.getState().addUnlockedBadge("badge_first");
    });

    expect(useGameUIStore.getState().unlockedBadgeIds).toEqual(["badge_first"]);
  });
});
