import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import type { LevelResult } from "@/shared/events/game-events";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { LevelResultHost } from "./LevelResultHost";

// 19 of 20 quarters: one wrong decision on the supervision.
const result: LevelResult = {
  stars: 4.75,
  maxStars: 5,
  rubrics: [
    { name: "Adequação da tarefa", points: 20, maxPoints: 20 },
    { name: "Brief da tarefa", points: 25, maxPoints: 25 },
    { name: "Avaliação da resposta", points: 35, maxPoints: 35 },
    { name: "Decisão e justificativa", points: 15, maxPoints: 20 },
  ],
};

function resultEvents(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) =>
    String(event).startsWith("level-result:"),
  );
}

describe("LevelResultHost", () => {
  beforeEach(() => {
    useGameUIStore.getState().closeLevelResult();
  });

  it("renders nothing until the level is complete", () => {
    const { container } = render(<LevelResultHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the whole stars earned and every rubric in points", () => {
    useGameUIStore.getState().openLevelResult(result);
    const { container } = render(<LevelResultHost />);

    expect(
      screen.getByRole("dialog", { name: "Pontuação Final" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "4 de 5 estrelas" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('img[data-earned="true"]')).toHaveLength(
      4,
    );
    expect(container.querySelectorAll('img[data-earned="false"]')).toHaveLength(
      1,
    );

    for (const { name, points, maxPoints } of result.rubrics) {
      const row = screen.getByText(name).closest("li");
      expect(row).toHaveTextContent(`${points}/${maxPoints}`);
    }
  });

  it("totals the rubric points above the stars, 100 for a perfect run", () => {
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);
    expect(screen.getByTestId("total-points")).toHaveTextContent(/^95$/);

    act(() => {
      useGameUIStore.getState().openLevelResult({
        stars: 5,
        maxStars: 5,
        rubrics: result.rubrics.map((r) => ({ ...r, points: r.maxPoints })),
      });
    });
    expect(screen.getByTestId("total-points")).toHaveTextContent(/^100$/);
  });

  it("cannot be closed: no close button, and ESC keeps it open", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(useGameUIStore.getState().levelResult).toBe(result);
    expect(resultEvents(emit)).toEqual([]);
    emit.mockRestore();
  });

  it("leads back to the office on the button", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    fireEvent.click(
      screen.getByRole("button", { name: "Retornar para o escritório" }),
    );

    expect(resultEvents(emit)).toEqual([["level-result:confirm", undefined]]);
    expect(useGameUIStore.getState().levelResult).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    emit.mockRestore();
  });

  it("leads back to the office on ENTER, once, and not on the dialogue keys", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "e" });
    fireEvent.keyDown(window, { key: "Enter", repeat: true });
    expect(resultEvents(emit)).toEqual([]);

    fireEvent.keyDown(window, { key: "Enter" });
    expect(resultEvents(emit)).toEqual([["level-result:confirm", undefined]]);
    emit.mockRestore();
  });
});
