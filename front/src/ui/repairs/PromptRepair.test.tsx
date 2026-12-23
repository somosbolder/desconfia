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
    frame: read("../terminal"),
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

// Without layout in jsdom the arrows do not move the cursor. ENTER picks the
// first pool block and ENTER again drops it in the first open field, so the
// fields fill in pool order. The last one sends the cursor to the button.
function fillFieldsInPoolOrder() {
  for (let i = 0; i < content.prompt.categories.length; i++) {
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
  }
}

function blockText(id: string): string {
  return content.prompt.blocks.find((b) => b.id === id)?.text ?? "";
}

// Fields in order: OBJETIVO, CONTEXTO, RESTRIÇÕES, FORMATO. Right blocks:
// b5, b7, b1 and b3. Distractors: b2, b4, b6 and b8.
const RIGHT_ORDER = ["b5", "b7", "b1", "b3", "b2", "b4", "b6", "b8"];

describe("PromptRepair", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
  });

  it("keeps validation disabled until every field holds a block", () => {
    seedPoolOrder(RIGHT_ORDER);
    renderPrompt();
    const validate = () =>
      screen.getByRole("button", { name: content.prompt.validateLabel });

    expect(validate()).toBeDisabled();
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(validate()).toBeDisabled();
  });

  it("takes one block per field, and leaves the distractors in the pool", () => {
    seedPoolOrder(RIGHT_ORDER);
    renderPrompt();

    fillFieldsInPoolOrder();

    expect(screen.getByTestId("zone-objetivo")).toHaveTextContent("1/1");
    expect(
      screen.getByRole("button", { name: content.prompt.validateLabel }),
    ).toBeEnabled();
    expect(screen.getByTestId("zone-pool")).toHaveTextContent(
      `${content.prompt.poolLabel} (4)`,
    );
  });

  it("warns about each wrong block and locks the right ones", () => {
    // OBJETIVO b5 is right. CONTEXTO gets the distractor b2, RESTRIÇÕES the
    // format block b3 and FORMATO the restriction block b1.
    seedPoolOrder(["b5", "b2", "b3", "b1", "b4", "b6", "b7", "b8"]);
    const { onAttempt, onSolved } = renderPrompt();

    fillFieldsInPoolOrder();
    fireEvent.keyDown(window, { key: "Enter" });

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: false,
        wrongCount: 3,
        choices: expect.arrayContaining([
          "objetivo:b5",
          "contexto:b2",
          "restricoes:b3",
          "formato:b1",
        ]),
      }),
    );
    expect(onSolved).not.toHaveBeenCalled();
    const progress = useGameUIStore.getState().repairProgress[INSTANCE] as {
      locked: string[];
    };
    expect(progress.locked).toEqual(["b5"]);

    const texts = Array.from(
      screen.getByTestId("prompt-warnings").querySelectorAll("p"),
    ).map((p) => p.textContent);
    expect(texts).toContain(
      `“${blockText("b2")}” é um pedido inadequado: pede uma conclusão pronta antes de olhar as evidências. Troque o bloco do campo “CONTEXTO”.`,
    );
    expect(texts).toContain(
      `Quase! “${blockText("b3")}” diz como o resultado deve ser apresentado, não o que a IA não pode afirmar ou inventar. Tente outro no campo “RESTRIÇÕES”.`,
    );
    expect(texts).toContain(
      `Quase! “${blockText("b1")}” diz o que a IA não pode afirmar ou inventar, não como o resultado deve ser apresentado. Tente outro no campo “FORMATO”.`,
    );
  });

  it("drops a block's warning once it leaves its field", () => {
    seedPoolOrder(["b5", "b2", "b3", "b1", "b4", "b6", "b7", "b8"]);
    renderPrompt();
    fillFieldsInPoolOrder();
    fireEvent.keyDown(window, { key: "Enter" });

    // A press on a placed block takes the cursor, and ENTER sends it back.
    fireEvent.pointerDown(screen.getByTestId("block-b2"));
    fireEvent.keyDown(window, { key: "Enter" });

    const warnings = screen.getByTestId("prompt-warnings");
    expect(warnings).not.toHaveTextContent(blockText("b2"));
    expect(warnings).toHaveTextContent(blockText("b3"));
    expect(screen.getByTestId("zone-contexto")).toHaveTextContent("0/1");
  });

  it("reports the solve once every field holds its block", () => {
    seedPoolOrder(RIGHT_ORDER);
    const { onAttempt, onSolved } = renderPrompt();

    fillFieldsInPoolOrder();
    fireEvent.keyDown(window, { key: "Enter" });

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: true, wrongCount: 0 }),
    );
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("restores placed blocks when the terminal opens again", () => {
    seedPoolOrder(RIGHT_ORDER);
    const first = renderPrompt();
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "Enter" });
    first.unmount();

    renderPrompt();
    const zone = screen.getByTestId("zone-objetivo");
    expect(zone).toHaveTextContent("1/1");
    expect(zone).toHaveTextContent(blockText("b5"));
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
