import { fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { LevelTransitionHost } from "./LevelTransitionHost";

function transitionEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("level-transition:"),
  );
}

describe("LevelTransitionHost", () => {
  beforeEach(() => {
    useGameUIStore.getState().closeLevelTransition();
  });

  it("renders nothing while the terminal is closed", () => {
    const { container } = render(<LevelTransitionHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("closes the panel and confirms the target level", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01" });
    render(<LevelTransitionHost />);

    fireEvent.click(
      screen.getByRole("button", { name: "Entrar no Arquivo Interno" }),
    );

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:confirm", { targetLevelId: "level_01" }],
    ]);
    expect(useGameUIStore.getState().levelTransition).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    emit.mockRestore();
  });

  it("reports a close on ESC, so the game resumes", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openLevelTransition({ targetLevelId: "level_01" });
    render(<LevelTransitionHost />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(transitionEvents(emit)).toEqual([
      ["level-transition:close", { targetLevelId: "level_01" }],
    ]);
    expect(useGameUIStore.getState().levelTransition).toBeNull();
    emit.mockRestore();
  });
});
