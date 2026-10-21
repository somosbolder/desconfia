import { fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import type { RepairContentBundle } from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { RepairHost } from "./RepairHost";
import type { RepairPanelProps } from "./types";

jest.mock("./PromptRepair", () => ({
  PromptRepair: ({ onSolved }: RepairPanelProps) => (
    <button type="button" onClick={onSolved}>
      resolver
    </button>
  ),
}));

jest.mock("./GroundingRepair", () => ({
  GroundingRepair: () => {
    throw new Error("panel crashed");
  },
}));

const content = {
  prompt: { terminal: "Terminal de Instruções" },
  grounding: { terminal: "Terminal de Evidências" },
} as unknown as RepairContentBundle;

describe("RepairHost", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
  });

  it("renders nothing while no repair is open", () => {
    const { container } = render(<RepairHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("reports the solve, then closes the panel", () => {
    const emit = jest.spyOn(EventBus, "emit");
    useGameUIStore
      .getState()
      .openRepair({ instanceId: "PH_1", kind: "prompt", content });
    render(<RepairHost />);

    fireEvent.click(screen.getByRole("button", { name: "resolver" }));

    const repairEvents = emit.mock.calls.filter(([event]) =>
      String(event).startsWith("repair:"),
    );
    expect(repairEvents).toEqual([
      ["repair:complete", { instanceId: "PH_1", kind: "prompt" }],
      ["repair:close", { instanceId: "PH_1", kind: "prompt" }],
    ]);
    expect(useGameUIStore.getState().activeRepair).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    emit.mockRestore();
  });

  it("closes the repair when the panel crashes, so the game resumes", () => {
    const emit = jest.spyOn(EventBus, "emit");
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    useGameUIStore
      .getState()
      .openRepair({ instanceId: "PH_2", kind: "grounding", content });
    render(<RepairHost />);

    expect(emit).toHaveBeenCalledWith("repair:close", {
      instanceId: "PH_2",
      kind: "grounding",
    });
    expect(useGameUIStore.getState().activeRepair).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    consoleError.mockRestore();
    emit.mockRestore();
  });
});
