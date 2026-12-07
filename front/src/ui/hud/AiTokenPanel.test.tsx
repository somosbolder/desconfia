import { act, render, screen } from "@testing-library/react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { AiTokenPanel } from "./AiTokenPanel";

function have(balance: number) {
  act(() => {
    useGameUIStore.getState().setAiTokens({ balance });
  });
}

function shortBy(missing: number, toFloor: number) {
  act(() => {
    useGameUIStore.getState().setAiTokenShortfall({ missing, toFloor });
  });
}

describe("AiTokenPanel", () => {
  beforeEach(() => {
    act(() => {
      useGameUIStore.getState().setAiTokens(null);
      useGameUIStore.getState().setAiTokenShortfall(null);
    });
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

  it("shows no warning while the elevator up asks for nothing more", () => {
    have(2);
    render(<AiTokenPanel />);
    expect(screen.queryByText(/SALDO INSUFICIENTE/)).toBeNull();
  });

  it("says in text how many tokens the elevator up still asks", () => {
    have(1);
    shortBy(2, 4);
    render(<AiTokenPanel />);
    expect(
      screen.getByText(
        "SALDO INSUFICIENTE: colete 2 tokens para subir ao andar 4",
      ),
    ).toBeInTheDocument();
  });

  it("says token for a single missing one", () => {
    have(2);
    shortBy(1, 4);
    render(<AiTokenPanel />);
    expect(
      screen.getByText(
        "SALDO INSUFICIENTE: colete 1 token para subir ao andar 4",
      ),
    ).toBeInTheDocument();
  });

  it("drops the warning once Marli has enough", () => {
    have(2);
    shortBy(1, 4);
    render(<AiTokenPanel />);
    act(() => useGameUIStore.getState().setAiTokenShortfall(null));
    expect(screen.queryByText(/SALDO INSUFICIENTE/)).toBeNull();
  });
});
