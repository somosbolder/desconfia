import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import { JUST_OPENED_MS } from "@/ui/repairs/RepairKeys";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { BackpackTutorialHost } from "./BackpackTutorialHost";

function openTutorial() {
  act(() => useGameUIStore.getState().openBackpackTutorial());
}

/** Lets the panel take ENTER, which it ignores right after it opens. */
function settle() {
  act(() => jest.advanceTimersByTime(JUST_OPENED_MS));
}

function closeEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("backpack-tutorial:"),
  );
}

describe("BackpackTutorialHost", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    act(() => useGameUIStore.getState().closeBackpackTutorial());
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("renders nothing while the tutorial is closed", () => {
    const { container } = render(<BackpackTutorialHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("starts on picking a block up, with E and its video", () => {
    openTutorial();
    render(<BackpackTutorialHost />);

    expect(
      screen.getByRole("heading", { name: "Pegar blocos de contexto" }),
    ).toBeInTheDocument();
    expect(screen.getByText("E", { selector: "kbd" })).toBeInTheDocument();
    const video = screen.getByLabelText(/pega um com a tecla E/);
    expect(video).toHaveProperty("loop", true);
    expect(video).toHaveProperty("muted", true);
    expect(video.querySelector("source")).toHaveAttribute(
      "src",
      "/assets/videos/tutorial/mochila-pegar.webm",
    );
  });

  it("shows TAB and the mouse drag on the second step", () => {
    openTutorial();
    render(<BackpackTutorialHost />);

    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    expect(
      screen.getByRole("heading", { name: "Soltar blocos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("TAB", { selector: "kbd" })).toBeInTheDocument();
    expect(screen.getByText("Arraste um bloco")).toBeInTheDocument();
    expect(
      screen.getByLabelText(/o mouse arrasta um bloco até a lixeira/),
    ).toBeInTheDocument();
  });

  it("goes back a step with the button and the left arrow", () => {
    openTutorial();
    render(<BackpackTutorialHost />);

    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(
      screen.getByRole("heading", { name: "Pegar blocos de contexto" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(
      screen.getByRole("heading", { name: "Pegar blocos de contexto" }),
    ).toBeInTheDocument();
  });

  it("shows the weight and the short jump on the third step", () => {
    openTutorial();
    render(<BackpackTutorialHost />);

    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    expect(
      screen.getByRole("heading", { name: "Peso da mochila" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/aparece salto reduzido/)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Com três blocos, ela pula baixo/),
    ).toBeInTheDocument();
  });

  it("closes with ENTER on the last step and tells the game", () => {
    openTutorial();
    render(<BackpackTutorialHost />);
    const emit = jest.spyOn(EventBus, "emit");
    settle();

    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(useGameUIStore.getState().backpackTutorialOpen).toBe(true);
    fireEvent.keyDown(window, { key: "Enter" });

    expect(useGameUIStore.getState().backpackTutorialOpen).toBe(false);
    expect(closeEvents(emit)).toEqual([["backpack-tutorial:close", undefined]]);
  });

  it("ignores the ENTER that closed Sof-IA's last line", () => {
    openTutorial();
    render(<BackpackTutorialHost />);

    fireEvent.keyDown(window, { key: "Enter" });

    expect(
      screen.getByRole("heading", { name: "Pegar blocos de contexto" }),
    ).toBeInTheDocument();
  });

  it("closes with the Entendi button, the X and ESC", () => {
    openTutorial();
    render(<BackpackTutorialHost />);

    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    fireEvent.click(screen.getByRole("button", { name: "Entendi" }));
    expect(useGameUIStore.getState().backpackTutorialOpen).toBe(false);

    openTutorial();
    fireEvent.click(screen.getByRole("button", { name: "Fechar tutorial" }));
    expect(useGameUIStore.getState().backpackTutorialOpen).toBe(false);

    openTutorial();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(useGameUIStore.getState().backpackTutorialOpen).toBe(false);
  });

  it("keeps TAB from opening the backpack behind it", () => {
    openTutorial();
    render(<BackpackTutorialHost />);
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(useGameUIStore.getState().backpackTutorialOpen).toBe(true);
  });
});
