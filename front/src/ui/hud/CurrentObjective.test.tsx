import { act, render, screen } from "@testing-library/react";

import { type MissionProgress, useGameUIStore } from "@/ui/state/game-ui-store";

import { CurrentObjective, currentObjective } from "./CurrentObjective";

function mission(
  missionId: string,
  steps: MissionProgress["steps"],
): MissionProgress {
  return { missionId, title: missionId, steps };
}

describe("currentObjective", () => {
  it("is null without missions", () => {
    expect(currentObjective([])).toBeNull();
  });

  it("is the first step not done of the first mission with one", () => {
    expect(
      currentObjective([
        mission("andar_1", [
          { text: "Religar o terminal de Instrução", done: true },
          { text: "Consertar o terminal de Instrução", done: true },
        ]),
        mission("andar_2", [
          { text: "Religar o terminal de Evidência", done: true },
          { text: "Consertar o terminal de Evidência", done: false },
        ]),
      ]),
    ).toBe("Consertar o terminal de Evidência");
  });

  it("counts the parts filled of a step that has them", () => {
    expect(
      currentObjective([
        mission("andar_1", [
          { text: "trechos encaixados", done: false, filled: 1, total: 3 },
        ]),
      ]),
    ).toBe("1/3 trechos encaixados");
  });

  it("is null once every step is done", () => {
    expect(
      currentObjective([
        mission("andar_4", [{ text: "Decidir o relatório", done: true }]),
      ]),
    ).toBeNull();
  });
});

describe("CurrentObjective", () => {
  beforeEach(() => {
    act(() => useGameUIStore.getState().setMissions([]));
  });

  it("renders nothing before a mission is handed out", () => {
    const { container } = render(<CurrentObjective />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows only the current step", () => {
    act(() =>
      useGameUIStore.getState().setMissions([
        mission("andar_1", [
          { text: "Religar o terminal de Instrução", done: false },
          { text: "Consertar o terminal de Instrução", done: false },
        ]),
      ]),
    );
    render(<CurrentObjective />);
    expect(screen.getByText("OBJETIVO")).toBeInTheDocument();
    expect(
      screen.getByText("Religar o terminal de Instrução"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Consertar o terminal de Instrução")).toBeNull();
  });
});
