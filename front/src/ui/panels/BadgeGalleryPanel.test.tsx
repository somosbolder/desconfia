import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { BadgeConfig } from "@/game/types/BadgeTypes";
import { useGameUIStore } from "../state/game-ui-store";
import BadgeGalleryPanel, { unlockedSummary } from "./BadgeGalleryPanel";

// The tests cover the panel as it ships, with locked badges.
jest.mock("@/lib/badgeCatalog", () => ({
  ...jest.requireActual("@/lib/badgeCatalog"),
  TEMP_SHOW_ALL_BADGES: false,
}));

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

function openWith(state: Partial<ReturnType<typeof useGameUIStore.getState>>) {
  act(() => {
    useGameUIStore.setState({
      badgeGalleryOpen: true,
      badges: MOCK_BADGES,
      unlockedBadgeIds: [],
      badgeError: null,
      ...state,
    });
  });
}

const item = (name: RegExp) => screen.getByRole("listitem", { name });

beforeEach(() => {
  useGameUIStore.setState({
    badgeGalleryOpen: false,
    badges: [],
    unlockedBadgeIds: [],
    badgeError: null,
  });
});

describe("unlockedSummary", () => {
  it("counts the unlocked badges against all of them", () => {
    expect(unlockedSummary(2, 8)).toBe("2 de 8 conquistas");
    expect(unlockedSummary(1, 1)).toBe("1 de 1 conquista");
  });
});

describe("BadgeGalleryPanel", () => {
  it("renders nothing while closed", () => {
    const { container } = render(<BadgeGalleryPanel />);
    expect(container.innerHTML).toBe("");
  });

  it("lists every badge with its name and description", () => {
    openWith({ unlockedBadgeIds: ["badge_first"] });
    render(<BadgeGalleryPanel />);

    expect(screen.getByRole("dialog", { name: "CONQUISTAS" })).toBeDefined();
    for (const badge of MOCK_BADGES) {
      expect(screen.getByText(badge.name)).toBeDefined();
      expect(screen.getByText(badge.description)).toBeDefined();
    }
    expect(screen.getByText(/^1 de 3 conquistas\./)).toBeDefined();
  });

  it("marks the locked badges and draws their icon in gray", () => {
    openWith({ unlockedBadgeIds: ["badge_first"] });
    render(<BadgeGalleryPanel />);

    expect(within(item(/^Primeira$/)).queryByText("Bloqueada")).toBeNull();
    const locked = item(/^Segunda, Bloqueada$/);
    expect(within(locked).getByText("Bloqueada")).toBeDefined();
    expect(locked.querySelector("img")?.getAttribute("src")).toBe(
      "/assets/badges/badge_second.png",
    );
  });

  it("unlocks a badge as the store gets it", async () => {
    openWith({});
    render(<BadgeGalleryPanel />);
    expect(screen.getAllByText("Bloqueada")).toHaveLength(3);

    act(() => {
      useGameUIStore.getState().addUnlockedBadge("badge_first");
    });

    await waitFor(() => {
      expect(screen.getAllByText("Bloqueada")).toHaveLength(2);
    });
  });

  it("focuses FECHAR, which closes it", () => {
    openWith({});
    render(<BadgeGalleryPanel />);

    const close = screen.getByRole("button", { name: "FECHAR" });
    expect(document.activeElement).toBe(close);
    act(() => {
      fireEvent.click(close);
    });
    expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
  });

  it("closes on ESC", () => {
    openWith({});
    render(<BadgeGalleryPanel />);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(useGameUIStore.getState().badgeGalleryOpen).toBe(false);
  });

  it("shows the error and a retry in place of the list", () => {
    const loadBadgeData = jest.fn(async () => {});
    openWith({ badgeError: "Nao foi possivel carregar.", loadBadgeData });
    render(<BadgeGalleryPanel />);

    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.queryByRole("list")).toBeNull();
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "TENTAR DE NOVO" }));
    });
    expect(loadBadgeData).toHaveBeenCalled();
  });

  it("does not duplicate a badge the store already has", () => {
    openWith({ unlockedBadgeIds: ["badge_first"] });
    act(() => {
      useGameUIStore.getState().addUnlockedBadge("badge_first");
    });
    expect(useGameUIStore.getState().unlockedBadgeIds).toEqual(["badge_first"]);
  });
});
