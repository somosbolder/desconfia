import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { BackpackPanel } from "./BackpackPanel";

function carry(weight: number) {
  act(() => {
    useGameUIStore.getState().setBackpack({ blocks: [], weight, capacity: 1 });
  });
}

describe("BackpackPanel", () => {
  beforeEach(() => {
    act(() => {
      useGameUIStore.getState().setBackpack(null);
      useGameUIStore.getState().setBackpackUsable(true);
    });
  });

  it("renders nothing in a level without a backpack", () => {
    const { container } = render(<BackpackPanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing on a floor where the backpack does not open", () => {
    carry(1);
    act(() => useGameUIStore.getState().setBackpackUsable(false));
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

  it("asks the game to open the backpack on a click", () => {
    carry(1);
    render(<BackpackPanel />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.click(screen.getByRole("button", { name: "Abrir mochila" }));

    expect(emit).toHaveBeenCalledWith("backpack:open-requested", undefined);
    emit.mockRestore();
  });

  it("asks the game for the backpack tutorial on a click", () => {
    carry(1);
    render(<BackpackPanel />);
    const emit = jest.spyOn(EventBus, "emit");

    fireEvent.click(
      screen.getByRole("button", { name: "Como usar a mochila" }),
    );

    expect(emit).toHaveBeenCalledWith(
      "backpack-tutorial:open-requested",
      undefined,
    );
    emit.mockRestore();
  });
});
