import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";

import {
  parseRepairContent,
  type RepairContentBundle,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { PromptRepair } from "./PromptRepair";
import { RepairModal } from "./RepairModal";

const INSTANCE = "PH_1";

function loadContent(): RepairContentBundle {
  const read = (name: string) =>
    JSON.parse(
      readFileSync(
        join(
          __dirname,
          "../../../public/assets/data/levels/level_01/repairs",
          `${name}.json`,
        ),
        "utf8",
      ),
    );
  const result = parseRepairContent({
    sources: read("sources"),
    prompt: read("prompt"),
    grounding: read("grounding"),
    verification: read("verification"),
    supervision: read("supervision"),
  });
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

const content = loadContent();

function seedPoolOrder(order: string[]) {
  useGameUIStore.getState().setRepairProgress(INSTANCE, {
    placement: {},
    locked: [],
    poolOrder: order,
    solved: false,
  });
}

function renderPrompt() {
  const props = {
    onAttempt: jest.fn(),
    onSolved: jest.fn(),
  };
  const view = render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <PromptRepair instanceId={INSTANCE} content={content} {...props} />
    </RepairModal>,
  );
  return { ...props, ...view };
}

// Without layout in jsdom the cursor stays on the first target, so ENTER
// picks the first pool block and ENTER again drops it in the first open zone.
function placeAllInPoolOrder() {
  for (let i = 0; i < content.prompt.blocks.length; i++) {
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
  }
}

describe("PromptRepair", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
  });

  it("keeps validation disabled until every block is placed", () => {
    renderPrompt();
    expect(
      screen.getByRole("button", { name: content.prompt.validateLabel }),
    ).toBeDisabled();
  });

  it("reports a wrong attempt and locks the blocks that were right", () => {
    // b3 lands in OBJETIVO and b2 in CONTEXTO: two blocks wrong.
    seedPoolOrder(["b1", "b3", "b2", "b4", "b5", "b6", "b7", "b8"]);
    const { onAttempt, onSolved } = renderPrompt();

    placeAllInPoolOrder();
    fireEvent.keyDown(window, { key: "Enter" });

    expect(onAttempt).toHaveBeenCalledWith({ correct: false, wrongCount: 2 });
    expect(onSolved).not.toHaveBeenCalled();
    const progress = useGameUIStore.getState().repairProgress[INSTANCE] as {
      locked: string[];
    };
    expect(progress.locked.sort()).toEqual([
      "b1",
      "b4",
      "b5",
      "b6",
      "b7",
      "b8",
    ]);
  });

  it("reports the solve as soon as every block is in its category", () => {
    seedPoolOrder(["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"]);
    const { onAttempt, onSolved } = renderPrompt();

    placeAllInPoolOrder();
    fireEvent.keyDown(window, { key: "Enter" });

    expect(onAttempt).toHaveBeenCalledWith({ correct: true, wrongCount: 0 });
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("restores placed blocks when the terminal opens again", () => {
    seedPoolOrder(["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"]);
    const first = renderPrompt();
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
    first.unmount();

    renderPrompt();
    const zone = screen.getByTestId("zone-objetivo");
    expect(zone).toHaveTextContent("1/2");
    expect(zone).toHaveTextContent(content.prompt.blocks[0]?.text ?? "");
  });

  it("ESC cancels a held block before it closes the terminal", () => {
    const onClose = jest.fn();
    render(
      <RepairModal label="Terminal" closeLabel="Fechar" onClose={onClose}>
        <PromptRepair
          instanceId={INSTANCE}
          content={content}
          onAttempt={jest.fn()}
          onSolved={jest.fn()}
        />
      </RepairModal>,
    );
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
