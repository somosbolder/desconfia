import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { parseContextBlocks } from "@/game/data/ContextBlockContent";
import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";
import type { BackpackBlock } from "@/shared/events/game-events";
import {
  parseRepairContent,
  type RepairContentBundle,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { AmbiguityRepair } from "./AmbiguityRepair";
import { RepairModal } from "./RepairModal";

const INSTANCE = "PH_2";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

function loadContent(): RepairContentBundle {
  const paths = LEVEL_REGISTRY.level_02?.data.repairs;
  if (!paths?.ambiguity) throw new Error("level_02 has no ambiguity terminal");
  const result = parseRepairContent({
    frame: readAsset(paths.frame),
    sources: readAsset(paths.sources),
    prompt: readAsset(paths.prompt),
    grounding: readAsset(paths.grounding),
    verification: readAsset(paths.verification),
    supervision: readAsset(paths.supervision),
    ambiguity: readAsset(paths.ambiguity),
  });
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

function loadBlocks(): Map<string, BackpackBlock> {
  const result = parseContextBlocks(
    readAsset(LEVEL_REGISTRY.level_02?.data.contextBlocks ?? ""),
  );
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return new Map(
    result.content.blocks.map(({ x: _x, y: _y, ...block }) => [
      block.id,
      block,
    ]),
  );
}

const content = loadContent();
const blocks = loadBlocks();
const A = blocks.get("andar2_a") as BackpackBlock;
const B = blocks.get("andar2_b") as BackpackBlock;
const puzzle = content.ambiguity;

function renderAmbiguity(inserted: BackpackBlock[]) {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <AmbiguityRepair
        instanceId={INSTANCE}
        content={content}
        blocks={inserted}
        {...props}
      />
    </RepairModal>,
  );
  return props;
}

const shape = (kind: string) => screen.getByTestId(`shape-${kind}`);
const button = () => screen.getByRole("button", { name: /CONFIRMA|CONCLUIR/ });
const place = (id: string) =>
  fireEvent.click(screen.getByTestId(`piece-${id}`));

describe("AmbiguityRepair", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameUIStore.getState().resetRepairs();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("marks the three vague expressions of the request", () => {
    renderAmbiguity([A, B]);

    const request = screen.getByTestId("ambiguity-request");
    const marks = request.querySelectorAll("mark");
    expect([...marks].map((m) => m.textContent?.slice(0, -2))).toEqual(
      puzzle?.shapes.map((s) => s.expression),
    );
  });

  it("shows each piece's fragment next to its text", () => {
    renderAmbiguity([A, B]);

    const glyph = screen
      .getByTestId("piece-andar2_b.alertas")
      .querySelector("[data-shape]");
    expect(glyph).toHaveAttribute("data-shape", "triangle");
    expect(glyph).toHaveAttribute("data-cut", "0.36");
  });

  it("lands a piece on its own shape, and gives back the one it replaces", () => {
    renderAmbiguity([A, B]);

    place("andar2_a.unidades");
    expect(shape("square")).toHaveAttribute("data-piece", "andar2_a.unidades");

    place("andar2_b.unidades");
    expect(shape("square")).toHaveAttribute("data-piece", "andar2_b.unidades");
    expect(screen.getByTestId("piece-andar2_a.unidades")).toHaveAccessibleName(
      `UNIDADES CRÍTICAS: ${A.snippets[0]?.text}`,
    );
  });

  it("waits for the three shapes before CONFIRMA", () => {
    renderAmbiguity([A, B]);
    place("andar2_a.unidades");
    place("andar2_a.alertas");
    expect(button()).toBeDisabled();

    place("andar2_a.entrega");
    expect(button()).toBeEnabled();
  });

  it("closes every shape with the exact wording, and solves", () => {
    const { onAttempt, onSolved } = renderAmbiguity([A, B]);
    // ENTER down the first column, the pieces of A.
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.keyDown(window, { key: "Enter" });

    fireEvent.click(button());
    expect(onAttempt).toHaveBeenCalledWith({ correct: true, wrongCount: 0 });
    act(() => jest.advanceTimersByTime(10_000));

    for (const kind of ["square", "triangle", "circle"]) {
      expect(shape(kind)).toHaveAttribute("data-fit", "exact");
    }
    expect(screen.getByTestId("verdict")).toHaveTextContent(
      `${puzzle?.success.title}.`,
    );
    fireEvent.click(button());
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("leaves a vague wording's shape open, and Sof-IA says why", () => {
    const { onAttempt } = renderAmbiguity([A, B]);
    place("andar2_a.unidades");
    place("andar2_b.alertas");
    place("andar2_a.entrega");

    fireEvent.click(button());
    act(() => jest.advanceTimersByTime(10_000));

    expect(onAttempt).toHaveBeenCalledWith({ correct: false, wrongCount: 1 });
    expect(shape("triangle")).toHaveAttribute("data-fit", "small");
    expect(shape("square")).toHaveAttribute("data-fit", "exact");
    const verdict = screen.getByTestId("verdict");
    expect(verdict).toHaveTextContent(`${puzzle?.mismatch.title}.`);
    expect(verdict).toHaveTextContent(
      `ÚLTIMOS ALERTAS: ${puzzle?.pieces["andar2_b.alertas"]?.feedback}`,
    );
  });

  it("takes a piece off its shape with ENTER on the shape", () => {
    renderAmbiguity([A, B]);
    place("andar2_a.unidades");

    // From the slots, down to the shapes' row.
    for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: "s" });
    fireEvent.keyDown(window, { key: "Enter" });

    expect(shape("square")).toHaveAttribute("data-piece", "");
    expect(
      within(shape("square")).getByText(puzzle?.dropHint ?? ""),
    ).toBeInTheDocument();
  });
});
