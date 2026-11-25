import { act, render, screen } from "@testing-library/react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { FloorIndicator } from "./FloorIndicator";

describe("FloorIndicator", () => {
  beforeEach(() => {
    act(() => useGameUIStore.getState().setPlayerFloor(null));
  });

  it("renders nothing in a level without floors", () => {
    const { container } = render(<FloorIndicator />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the floor out of the level's floors", () => {
    act(() => useGameUIStore.getState().setPlayerFloor({ floor: 2, total: 4 }));
    render(<FloorIndicator />);
    const floor = screen.getByRole("status", { name: "Andar 2 de 4" });
    expect(floor).toHaveTextContent("ANDAR2/4");
  });

  it("follows Marli up the elevator", () => {
    act(() => useGameUIStore.getState().setPlayerFloor({ floor: 3, total: 4 }));
    render(<FloorIndicator />);
    act(() => useGameUIStore.getState().setPlayerFloor({ floor: 4, total: 4 }));
    expect(screen.getByRole("status", { name: "Andar 4 de 4" })).toBeVisible();
  });
});
