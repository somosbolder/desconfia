import { act, render, screen } from "@testing-library/react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { AiTokenPanel } from "./AiTokenPanel";

function have(balance: number) {
  act(() => {
    useGameUIStore.getState().setAiTokens({ balance });
  });
}

describe("AiTokenPanel", () => {
  beforeEach(() => {
    act(() => useGameUIStore.getState().setAiTokens(null));
  });

  it("renders nothing in a level without AI tokens", () => {
    const { container } = render(<AiTokenPanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows no tokens at the start of a level that has them", () => {
    have(0);
    render(<AiTokenPanel />);
    const counter = screen.getByRole("status", { name: "Tokens de IA: 0" });
    expect(counter).toHaveTextContent("x 0");
  });

  it("follows the balance", () => {
    have(1);
    render(<AiTokenPanel />);
    have(3);
    const counter = screen.getByRole("status", { name: "Tokens de IA: 3" });
    expect(counter).toHaveTextContent("x 3");
  });
});
