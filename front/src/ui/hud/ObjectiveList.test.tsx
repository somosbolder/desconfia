import { render, screen } from "@testing-library/react";

import type { MissionProgress } from "@/ui/state/game-ui-store";

import { ObjectiveList } from "./ObjectiveList";

let mockMissions: MissionProgress[] = [];

jest.mock("@/ui/state/game-ui-store", () => ({
  useGameUIStore: (selector: (state: { missions: unknown[] }) => unknown) =>
    selector({ missions: mockMissions }),
}));

jest.mock("@/game/constants/LayoutConfig", () => ({
  LayoutConfig: {
    COLORS: { PANEL_INNER_BG_CSS: "#2a2b2b" },
  },
}));

beforeEach(() => {
  mockMissions = [];
});

describe("ObjectiveList", () => {
  it("renders nothing without missions", () => {
    const { container } = render(<ObjectiveList />);
    expect(container.firstChild).toBeNull();
  });

  it("shows a plain step without a 0/0 count", () => {
    mockMissions = [
      {
        missionId: "andar_1",
        title: "Andar 1",
        steps: [
          { text: "Religar o terminal", done: false, filled: 0, total: 0 },
        ],
      },
    ];
    render(<ObjectiveList />);
    expect(screen.getByText("Religar o terminal")).toBeTruthy();
    expect(screen.queryByText(/0\/0/)).toBeNull();
  });

  it("shows the count of a step with progress", () => {
    mockMissions = [
      {
        missionId: "andar_1",
        title: "Andar 1",
        steps: [{ text: "Consertar", done: false, filled: 1, total: 3 }],
      },
    ];
    render(<ObjectiveList />);
    expect(screen.getByText("1/3 Consertar")).toBeTruthy();
  });
});
