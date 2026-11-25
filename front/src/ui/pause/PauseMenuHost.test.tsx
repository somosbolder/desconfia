import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { PauseMenuHost } from "./PauseMenuHost";

jest.mock("./AudioSettings", () => ({
  AudioSettings: () => <div>sliders</div>,
}));

const LEAVE = "VOLTAR AO ESCRITÓRIO";

function openPause(isPhase = true) {
  act(() => useGameUIStore.setState({ pauseOpen: true, isPhase }));
  render(<PauseMenuHost />);
}

function press(key: string, init: KeyboardEventInit = {}) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, ...init }));
  });
}

describe("PauseMenuHost", () => {
  beforeEach(() => {
    act(() =>
      useGameUIStore.setState({
        pauseOpen: false,
        isPhase: false,
        missionClock: null,
      }),
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it("renders nothing while the game runs", () => {
    const { container } = render(<PauseMenuHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the menu, the controls and the sound", () => {
    openPause();
    const menu = screen.getByRole("dialog", { name: "JOGO PAUSADO" });
    expect(menu).toHaveTextContent("CONTINUAR");
    expect(screen.getByRole("region", { name: "Controles" })).toHaveTextContent(
      "Pausar",
    );
    expect(screen.getByRole("region", { name: "Som" })).toHaveTextContent(
      "sliders",
    );
  });

  it("tells how to get back to the game", () => {
    openPause();
    expect(screen.getByText("Aperte ESC para voltar ao jogo.")).toBeVisible();
  });

  it("says the clock waits, in a level that has one", () => {
    act(() =>
      useGameUIStore.setState({
        missionClock: { remainingMs: 60_000, critical: false },
      }),
    );
    openPause();
    expect(
      screen.getByText(
        "O relógio fica parado enquanto o menu está aberto. Aperte ESC para voltar ao jogo.",
      ),
    ).toBeVisible();
  });

  it("starts with the focus on CONTINUAR", () => {
    openPause();
    expect(screen.getByRole("button", { name: "CONTINUAR" })).toHaveFocus();
  });

  it("continues the game from CONTINUAR", () => {
    openPause();
    fireEvent.click(screen.getByRole("button", { name: "CONTINUAR" }));
    expect(useGameUIStore.getState().pauseOpen).toBe(false);
  });

  it("continues the game with ESC", () => {
    openPause();
    press("Escape");
    expect(useGameUIStore.getState().pauseOpen).toBe(false);
  });

  it("has no way back to the office from the office", () => {
    openPause(false);
    expect(screen.queryByRole("button", { name: LEAVE })).toBeNull();
  });

  it("asks before leaving, and says the phase's progress is lost", () => {
    const emit = jest.spyOn(EventBus, "emit");
    openPause();
    fireEvent.click(screen.getByRole("button", { name: LEAVE }));

    expect(
      screen.getByRole("dialog", { name: "Voltar ao escritório?" }),
    ).toHaveTextContent("Todo o progresso desta fase será perdido.");
    expect(screen.getByRole("button", { name: "CANCELAR" })).toHaveFocus();
    expect(emit).not.toHaveBeenCalledWith("pause:leave-level", undefined);
    expect(useGameUIStore.getState().pauseOpen).toBe(true);
  });

  it("backs out of the confirmation with CANCELAR or ESC", () => {
    openPause();
    fireEvent.click(screen.getByRole("button", { name: LEAVE }));
    fireEvent.click(screen.getByRole("button", { name: "CANCELAR" }));
    expect(screen.getByRole("dialog", { name: "JOGO PAUSADO" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: LEAVE }));
    press("Escape");
    expect(screen.getByRole("dialog", { name: "JOGO PAUSADO" })).toBeVisible();
    expect(useGameUIStore.getState().pauseOpen).toBe(true);
  });

  it("leaves for the office once confirmed", () => {
    const emit = jest.spyOn(EventBus, "emit");
    openPause();
    fireEvent.click(screen.getByRole("button", { name: LEAVE }));
    fireEvent.click(screen.getByRole("button", { name: LEAVE }));

    expect(emit).toHaveBeenCalledWith("pause:leave-level", undefined);
    expect(useGameUIStore.getState().pauseOpen).toBe(false);
  });

  it("keeps TAB inside the menu", () => {
    openPause();
    fireEvent.click(screen.getByRole("button", { name: LEAVE }));
    const cancel = screen.getByRole("button", { name: "CANCELAR" });
    const leave = screen.getByRole("button", { name: LEAVE });

    act(() => leave.focus());
    press("Tab");
    expect(cancel).toHaveFocus();
    press("Tab", { shiftKey: true });
    expect(leave).toHaveFocus();
  });
});
