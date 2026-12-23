import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import type { LevelResult } from "@/shared/events/game-events";
import { JUST_OPENED_MS } from "@/ui/repairs/RepairKeys";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { LevelResultHost } from "./LevelResultHost";

// 19 of 20 quarters: one wrong decision on the supervision.
const result: LevelResult = {
  stars: 4.75,
  maxStars: 5,
  rubrics: [
    {
      name: "Pedido à IA",
      description: "Pedir com objetivo, contexto, restrições e formato.",
      points: 20,
      maxPoints: 20,
      errors: 0,
    },
    {
      name: "Uso das fontes",
      description: "Ligar cada afirmação à fonte que a comprova.",
      points: 25,
      maxPoints: 25,
      errors: 0,
    },
    {
      name: "Conferência da resposta",
      description: "Conferir cada trecho da resposta nas fontes.",
      points: 35,
      maxPoints: 35,
      errors: 0,
    },
    {
      name: "Decisão final",
      description: "Decidir se a resposta pode ser enviada.",
      points: 15,
      maxPoints: 20,
      errors: 1,
    },
  ],
};

function row(name: string) {
  const li = screen.getByText(name).closest("li");
  if (!li) throw new Error(`no row for ${name}`);
  return li;
}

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

  it("announces that the level is over", () => {
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    expect(
      screen.getByRole("dialog", { name: "Fase concluída" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Fase concluída" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Você consertou todos os terminais."),
    ).toBeInTheDocument();
  });

  it("fits the panel to the rubrics, narrower than a terminal", () => {
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    expect(screen.getByRole("dialog", { name: "Fase concluída" })).toHaveStyle({
      width: "min(94%, 890px)",
    });
  });

  it("fills the stars in quarters, so one error does not dim a whole star", () => {
    useGameUIStore.getState().openLevelResult(result);
    const { container } = render(<LevelResultHost />);

    expect(
      screen.getByRole("img", { name: "4,75 de 5 estrelas" }),
    ).toBeInTheDocument();
    const fills = [...container.querySelectorAll("[data-fill]")].map((star) =>
      star.getAttribute("data-fill"),
    );
    expect(fills).toEqual(["1", "1", "1", "1", "0.75"]);
  });

  it("explains every rubric in one line, with its points", () => {
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    for (const { name, description, points, maxPoints } of result.rubrics) {
      expect(row(name)).toHaveTextContent(description);
      expect(row(name)).toHaveTextContent(`${points}/${maxPoints}`);
    }
  });

  it("tells on every rubric what its errors cost", () => {
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    expect(row("Pedido à IA")).toHaveTextContent("sem erros");
    expect(row("Decisão final")).toHaveTextContent("1 erro · −5 pontos");
    expect(
      screen.getByText(/^Cada erro desconta 5 pontos\./),
    ).toBeInTheDocument();
  });

  it("counts the points the errors actually cost, not 5 per error", () => {
    // Three wrong switches on a 2-quarter challenge keep 1 quarter.
    useGameUIStore.getState().openLevelResult({
      ...result,
      rubrics: [{ ...result.rubrics[0], points: 15, errors: 3 }],
    });
    render(<LevelResultHost />);
    expect(row("Pedido à IA")).toHaveTextContent("3 erros · −5 pontos");
  });

  it("totals the rubric points out of the max, 100 for a perfect run", () => {
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);
    expect(screen.getByTestId("total-points")).toHaveTextContent(/^95$/);
    expect(screen.getByText("/ 100")).toBeInTheDocument();

    act(() => {
      useGameUIStore.getState().openLevelResult({
        stars: 5,
        maxStars: 5,
        rubrics: result.rubrics.map((r) => ({
          ...r,
          points: r.maxPoints,
          errors: 0,
        })),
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
    jest.useFakeTimers();
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);
    act(() => jest.advanceTimersByTime(JUST_OPENED_MS));

    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "e" });
    fireEvent.keyDown(window, { key: "Enter", repeat: true });
    expect(resultEvents(emit)).toEqual([]);

    fireEvent.keyDown(window, { key: "Enter" });
    expect(resultEvents(emit)).toEqual([["level-result:confirm", undefined]]);
    emit.mockRestore();
    jest.useRealTimers();
  });

  it("ignores ENTER right after it opens, so the farewell's last press does not skip it", () => {
    jest.useFakeTimers();
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().openLevelResult(result);
    render(<LevelResultHost />);

    fireEvent.keyDown(window, { key: "Enter" });
    act(() => jest.advanceTimersByTime(JUST_OPENED_MS - 1));
    fireEvent.keyDown(window, { key: "Enter" });
    expect(resultEvents(emit)).toEqual([]);

    act(() => jest.advanceTimersByTime(1));
    fireEvent.keyDown(window, { key: "Enter" });
    expect(resultEvents(emit)).toEqual([["level-result:confirm", undefined]]);
    emit.mockRestore();
    jest.useRealTimers();
  });
});
