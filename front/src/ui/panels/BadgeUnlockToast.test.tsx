import { act, render, screen, within } from "@testing-library/react";
import { BADGE_CATALOG } from "@/lib/badgeCatalog";
import { useDialogueStore } from "../state/dialogue-store";
import { useGameUIStore } from "../state/game-ui-store";
import {
  announcementDuration,
  announcementLabel,
  BadgeUnlockToast,
} from "./BadgeUnlockToast";

const [FIRST, SECOND, THIRD] = BADGE_CATALOG;
const EXIT_MS = 250;

const announce = (...ids: string[]) =>
  act(() => {
    for (const id of ids) useGameUIStore.getState().announceBadge(id);
  });

beforeEach(() => {
  jest.useFakeTimers();
  useGameUIStore.setState({ badgeAnnouncement: null });
  useDialogueStore.setState({ dialogueBottom: null });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("announceBadge", () => {
  it("groups the badges that come while the popup is on screen", () => {
    announce(FIRST.id, SECOND.id, FIRST.id);
    expect(useGameUIStore.getState().badgeAnnouncement?.badgeIds).toEqual([
      FIRST.id,
      SECOND.id,
    ]);
  });

  it("starts a new popup once the current one is leaving", () => {
    announce(FIRST.id);
    const first = useGameUIStore.getState().badgeAnnouncement;
    act(() => {
      useGameUIStore.getState().dismissBadgeAnnouncement(first?.id ?? "");
    });
    announce(SECOND.id);
    const next = useGameUIStore.getState().badgeAnnouncement;
    expect(next?.id).not.toBe(first?.id);
    expect(next?.badgeIds).toEqual([SECOND.id]);
  });

  it("ignores the exit of a popup that is no longer on screen", () => {
    announce(FIRST.id);
    act(() => {
      useGameUIStore.getState().removeBadgeAnnouncement("old");
    });
    expect(useGameUIStore.getState().badgeAnnouncement).not.toBeNull();
  });
});

describe("announcementDuration", () => {
  it("gives each badge past the first more time, up to a cap", () => {
    expect(announcementDuration(1)).toBe(4000);
    expect(announcementDuration(3)).toBe(6000);
    expect(announcementDuration(8)).toBe(7000);
  });
});

describe("announcementLabel", () => {
  it("says how many badges came together", () => {
    expect(announcementLabel(1)).toBe("Conquista desbloqueada");
    expect(announcementLabel(3)).toBe("3 conquistas desbloqueadas");
  });
});

describe("BadgeUnlockToast", () => {
  it("renders nothing without a badge to show", () => {
    const { container } = render(<BadgeUnlockToast />);
    expect(container.innerHTML).toBe("");
  });

  it("shows one badge with its name and description", () => {
    announce(FIRST.id);
    render(<BadgeUnlockToast />);
    const popup = screen.getByRole("status");
    expect(within(popup).getByText("Conquista desbloqueada")).toBeDefined();
    expect(within(popup).getByText(FIRST.name)).toBeDefined();
    expect(within(popup).getByText(FIRST.description)).toBeDefined();
  });

  it("shows badges unlocked together in one popup, by name", () => {
    announce(FIRST.id, SECOND.id, THIRD.id);
    render(<BadgeUnlockToast />);
    const popup = screen.getByRole("status");
    expect(within(popup).getByText("3 conquistas desbloqueadas")).toBeDefined();
    expect(within(popup).getAllByRole("listitem")).toHaveLength(3);
    expect(within(popup).queryByText(FIRST.description)).toBeNull();
  });

  it.each([
    ["one badge", [FIRST.id]],
    ["badges together", [FIRST.id, SECOND.id, THIRD.id]],
  ])("shows %s below the dialogue box, and at the top without one", (_, ids) => {
    announce(...ids);
    render(<BadgeUnlockToast />);
    const popup = screen.getByRole("status");
    expect(popup).toHaveStyle({ top: "6%" });

    act(() => useDialogueStore.getState().setDialogueBottom(268));
    expect(popup).toHaveStyle({ top: "284px" });

    act(() => useDialogueStore.getState().setDialogueBottom(null));
    expect(popup).toHaveStyle({ top: "6%" });
  });

  it("leaves after its time, and a badge joining it restarts the time", () => {
    announce(FIRST.id);
    render(<BadgeUnlockToast />);

    act(() => {
      jest.advanceTimersByTime(announcementDuration(1) - 1);
    });
    announce(SECOND.id);
    act(() => {
      jest.advanceTimersByTime(announcementDuration(2) - 1);
    });
    expect(useGameUIStore.getState().badgeAnnouncement?.exiting).toBe(false);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(useGameUIStore.getState().badgeAnnouncement?.exiting).toBe(true);
    act(() => {
      jest.advanceTimersByTime(EXIT_MS);
    });
    expect(useGameUIStore.getState().badgeAnnouncement).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
