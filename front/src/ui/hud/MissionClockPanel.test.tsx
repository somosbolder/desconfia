import { act, render, screen } from "@testing-library/react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { MissionClockPanel } from "./MissionClockPanel";

afterEach(() => {
  act(() => useGameUIStore.getState().setMissionClock(null));
});

describe("MissionClockPanel", () => {
  it("renders nothing on a level without a clock", () => {
    const { container } = render(<MissionClockPanel />);

    expect(container.firstChild).toBeNull();
  });

  it("shows the time left as mm:ss", () => {
    act(() =>
      useGameUIStore
        .getState()
        .setMissionClock({ remainingMs: 12 * 60_000, critical: false }),
    );
    render(<MissionClockPanel />);

    const timer = screen.getByRole("timer");
    expect(timer.textContent).toBe("12:00");
    expect(timer.getAttribute("aria-label")).toBe("Tempo restante: 12:00");
    expect(screen.queryByText("TEMPO CRÍTICO")).toBeNull();
  });

  it("marks critical time with a label, not only a color", () => {
    act(() =>
      useGameUIStore
        .getState()
        .setMissionClock({ remainingMs: 2 * 60_000, critical: true }),
    );
    render(<MissionClockPanel />);

    expect(screen.getByRole("timer").textContent).toBe("02:00");
    expect(screen.getByText("TEMPO CRÍTICO")).toBeTruthy();
  });

  it("follows the store as the clock counts down", () => {
    act(() =>
      useGameUIStore
        .getState()
        .setMissionClock({ remainingMs: 61_000, critical: true }),
    );
    render(<MissionClockPanel />);

    act(() =>
      useGameUIStore
        .getState()
        .setMissionClock({ remainingMs: 59_500, critical: true }),
    );

    expect(screen.getByRole("timer").textContent).toBe("01:00");
  });
});
