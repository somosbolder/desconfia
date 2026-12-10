import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import { JUST_OPENED_MS } from "@/ui/repairs/RepairKeys";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { GameOverHost } from "./GameOverHost";

function gameOverEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("game-over:"),
  );
}

describe("GameOverHost", () => {
  beforeEach(() => {
    useGameUIStore.getState().closeGameOver();
  });

  it("renders nothing while there is time", () => {
    const { container } = render(<GameOverHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("says the mission failed because the time ran out", () => {
    useGameUIStore.getState().openGameOver();
    render(<GameOverHost />);

    expect(
      screen.getByRole("dialog", { name: "MISSÃO NÃO CONCLUÍDA" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "TEMPO ESGOTADO: tente outra estratégia e revise o contexto.",
      ),
    ).toBeInTheDocument();
  });

  it("cannot be closed: no close button, and ESC keeps it open", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openGameOver();
    render(<GameOverHost />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(useGameUIStore.getState().gameOver).toBe(true);
    expect(gameOverEvents(emit)).toEqual([]);
    emit.mockRestore();
  });

  it("retries on the button", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openGameOver();
    render(<GameOverHost />);

    fireEvent.click(screen.getByRole("button", { name: "TENTAR NOVAMENTE" }));

    expect(gameOverEvents(emit)).toEqual([["game-over:retry", undefined]]);
    expect(useGameUIStore.getState().gameOver).toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    emit.mockRestore();
  });

  it("retries on ENTER, once, and not on the dialogue keys", () => {
    jest.useFakeTimers();
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openGameOver();
    render(<GameOverHost />);
    act(() => jest.advanceTimersByTime(JUST_OPENED_MS));

    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "e" });
    fireEvent.keyDown(window, { key: "Enter", repeat: true });
    expect(gameOverEvents(emit)).toEqual([]);

    fireEvent.keyDown(window, { key: "Enter" });
    expect(gameOverEvents(emit)).toEqual([["game-over:retry", undefined]]);
    emit.mockRestore();
    jest.useRealTimers();
  });

  it("ignores ENTER right after it opens, so a press meant for a dialogue does not retry", () => {
    jest.useFakeTimers();
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openGameOver();
    render(<GameOverHost />);

    fireEvent.keyDown(window, { key: "Enter" });
    act(() => jest.advanceTimersByTime(JUST_OPENED_MS - 1));
    fireEvent.keyDown(window, { key: "Enter" });
    expect(gameOverEvents(emit)).toEqual([]);

    act(() => jest.advanceTimersByTime(1));
    fireEvent.keyDown(window, { key: "Enter" });
    expect(gameOverEvents(emit)).toEqual([["game-over:retry", undefined]]);
    emit.mockRestore();
    jest.useRealTimers();
  });
});
