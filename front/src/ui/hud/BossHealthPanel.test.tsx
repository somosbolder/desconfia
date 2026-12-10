import { act, render, screen } from "@testing-library/react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { BossHealthPanel } from "./BossHealthPanel";

function health(remaining: number | null, total = 3) {
  act(() => {
    useGameUIStore
      .getState()
      .setBossHealth(remaining === null ? null : { remaining, total });
  });
}

function filledPips(container: HTMLElement) {
  return container.querySelectorAll('[data-filled="true"]').length;
}

describe("BossHealthPanel", () => {
  beforeEach(() => health(null));

  it("renders nothing while no boss fights", () => {
    const { container } = render(<BossHealthPanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a full life when the fight begins", () => {
    health(3);
    const { container } = render(<BossHealthPanel />);
    expect(
      screen.getByRole("status", { name: "Vida do chefe: 3 de 3" }),
    ).toBeInTheDocument();
    expect(filledPips(container)).toBe(3);
  });

  it("empties a pip for each hit", () => {
    health(3);
    const { container } = render(<BossHealthPanel />);
    health(1);
    expect(
      screen.getByRole("status", { name: "Vida do chefe: 1 de 3" }),
    ).toBeInTheDocument();
    expect(filledPips(container)).toBe(1);
    expect(container.querySelectorAll('[data-filled="false"]')).toHaveLength(2);
  });

  it("goes away once the boss is gone", () => {
    health(0);
    const { container } = render(<BossHealthPanel />);
    health(null);
    expect(container).toBeEmptyDOMElement();
  });
});
