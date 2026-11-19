import { act, render, screen } from "@testing-library/react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { BackpackPanel } from "./BackpackPanel";

function carry(weight: number) {
  act(() => {
    useGameUIStore.getState().setBackpack({ blocks: [], weight, capacity: 1 });
  });
}

describe("BackpackPanel", () => {
  beforeEach(() => {
    act(() => useGameUIStore.getState().setBackpack(null));
  });

  it("renders nothing in a level without a backpack", () => {
    const { container } = render(<BackpackPanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the empty capacity with nothing carried", () => {
    carry(0);
    render(<BackpackPanel />);
    expect(screen.getByRole("status")).toHaveTextContent("0/1");
    expect(screen.getAllByTestId("backpack-slot")).toHaveLength(1);
    expect(screen.queryByText("salto reduzido")).not.toBeInTheDocument();
  });

  it("draws one square per weight unit and says the jump is short", () => {
    carry(3);
    render(<BackpackPanel />);
    expect(screen.getAllByTestId("backpack-slot")).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent("3/1");
    expect(screen.getByText("salto reduzido")).toBeInTheDocument();
  });
});
