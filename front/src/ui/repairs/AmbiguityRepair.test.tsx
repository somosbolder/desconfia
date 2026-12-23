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

// The first digits of the session id pick the order of the shapes. Zero keeps
// the content's order; one draws square, circle, triangle.
const SESSION_KEY = "desconfia:gameSessionId";
const CONTENT_ORDER = "00000000-0000-4000-8000-000000000000";
const OTHER_ORDER = "00000001-0000-4000-8000-000000000000";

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
const spot = (kind: string) => screen.getByTestId(`spot-${kind}`);
const button = () => screen.getByRole("button", { name: /CONFIRMA|CONCLUIR/ });
const fragmentIn = (kind: string) =>
  shape(kind).querySelector("[data-fragment]");

/** Picks a piece in its slot, then clicks the spot. */
function put(id: string, kind: string) {
  fireEvent.click(screen.getByTestId(`piece-${id}`));
  const target = spot(kind);
  const into =
    within(target).queryByText(puzzle?.dropHint ?? "") ??
    target.querySelector('[data-testid^="placed-"]');
  if (!into) throw new Error(`no place to click in spot-${kind}`);
  fireEvent.click(into);
}

describe("AmbiguityRepair", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameUIStore.getState().resetRepairs();
    window.sessionStorage.setItem(SESSION_KEY, CONTENT_ORDER);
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

  it("gives each piece a color of its own", () => {
    renderAmbiguity([A, B]);

    const colors = [...A.snippets, ...B.snippets].map((snippet) =>
      screen
        .getByTestId(`piece-${snippet.id}`)
        .querySelector("[data-color]")
        ?.getAttribute("data-color"),
    );
    expect(colors).toHaveLength(6);
    expect(new Set(colors).size).toBe(6);
  });

  it("paints a closed shape in its piece's color, and leaves the others white", () => {
    renderAmbiguity([A, B]);
    put("andar2_a.unidades", "square");
    put("andar2_b.alertas", "triangle");
    put("andar2_a.entrega", "circle");
    const colorOfPiece = (id: string) =>
      screen
        .getByTestId(`placed-${id}`)
        .querySelector("[data-color]")
        ?.getAttribute("data-color");
    expect(shape("square")).toHaveAttribute("data-color", "");

    fireEvent.click(button());
    act(() => jest.advanceTimersByTime(10_000));

    expect(shape("square")).toHaveAttribute(
      "data-color",
      colorOfPiece("andar2_a.unidades"),
    );
    expect(shape("circle")).toHaveAttribute(
      "data-color",
      colorOfPiece("andar2_a.entrega"),
    );
    expect(shape("triangle")).toHaveAttribute("data-color", "");
  });

  it("holds a clicked piece until the player picks a spot", () => {
    renderAmbiguity([A, B]);

    fireEvent.click(screen.getByTestId("piece-andar2_a.unidades"));
    for (const kind of ["square", "triangle", "circle"]) {
      expect(spot(kind)).toHaveAttribute("data-piece", "");
    }

    fireEvent.click(within(spot("circle")).getByText(puzzle?.dropHint ?? ""));
    expect(spot("circle")).toHaveAttribute("data-piece", "andar2_a.unidades");
    expect(spot("square")).toHaveAttribute("data-piece", "");
  });

  it("keeps the fragments out of the shapes until CONFIRMA", () => {
    renderAmbiguity([A, B]);
    put("andar2_a.unidades", "square");

    expect(shape("square")).toHaveAttribute("data-fit", "open");
    expect(fragmentIn("square")).toBeNull();
  });

  it("gives back the piece a spot held", () => {
    renderAmbiguity([A, B]);

    put("andar2_a.unidades", "square");
    put("andar2_b.unidades", "square");
    expect(spot("square")).toHaveAttribute("data-piece", "andar2_b.unidades");
    expect(screen.getByTestId("piece-andar2_a.unidades")).toHaveAccessibleName(
      `UNIDADES CRÍTICAS: ${A.snippets[0]?.text}`,
    );
  });

  it("waits for the three spots before CONFIRMA", () => {
    renderAmbiguity([A, B]);
    put("andar2_a.unidades", "square");
    put("andar2_a.alertas", "triangle");
    expect(button()).toBeDisabled();

    put("andar2_a.entrega", "circle");
    expect(button()).toBeEnabled();
  });

  it("closes every shape with the exact wording, and solves", () => {
    const { onAttempt, onSolved } = renderAmbiguity([A, B]);
    put("andar2_a.unidades", "square");
    put("andar2_a.alertas", "triangle");
    put("andar2_a.entrega", "circle");

    fireEvent.click(button());
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
        choices: [
          "square:andar2_a.unidades",
          "triangle:andar2_a.alertas",
          "circle:andar2_a.entrega",
        ],
      }),
    );
    act(() => jest.advanceTimersByTime(10_000));

    for (const kind of ["square", "triangle", "circle"]) {
      expect(shape(kind)).toHaveAttribute("data-fit", "exact");
      expect(fragmentIn(kind)).toHaveAttribute("data-fragment", kind);
    }
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("leaves a vague wording's shape open, and Sof-IA says why", () => {
    const { onAttempt } = renderAmbiguity([A, B]);
    put("andar2_a.unidades", "square");
    put("andar2_b.alertas", "triangle");
    put("andar2_a.entrega", "circle");

    fireEvent.click(button());
    act(() => jest.advanceTimersByTime(10_000));

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 1 }),
    );
    expect(shape("triangle")).toHaveAttribute("data-fit", "small");
    expect(shape("square")).toHaveAttribute("data-fit", "exact");
    const verdict = screen.getByTestId("verdict");
    expect(verdict).toHaveTextContent(`${puzzle?.mismatch.title}.`);
    expect(verdict).toHaveTextContent(
      `ÚLTIMOS ALERTAS: ${puzzle?.pieces["andar2_b.alertas"]?.feedback}`,
    );
  });

  it("refuses a fragment on another expression's shape", () => {
    const { onAttempt } = renderAmbiguity([A, B]);
    put("andar2_a.unidades", "triangle");
    put("andar2_a.alertas", "square");
    put("andar2_a.entrega", "circle");

    fireEvent.click(button());
    act(() => jest.advanceTimersByTime(10_000));

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 2 }),
    );
    expect(shape("triangle")).toHaveAttribute("data-fit", "other");
    expect(fragmentIn("triangle")).toHaveAttribute("data-fragment", "square");
    expect(shape("square")).toHaveAttribute("data-fit", "other");
    expect(shape("circle")).toHaveAttribute("data-fit", "exact");
    expect(screen.getByTestId("verdict")).toHaveTextContent(
      `UNIDADES CRÍTICAS: ${puzzle?.misplaced}`,
    );
  });

  it("walks the spots with the keyboard while a piece is held", () => {
    renderAmbiguity([A, B]);

    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "d" });
    fireEvent.keyDown(window, { key: "Enter" });

    expect(spot("triangle")).toHaveAttribute("data-piece", "andar2_a.unidades");
  });

  it("takes a piece off its spot with ENTER on the spot", () => {
    renderAmbiguity([A, B]);
    put("andar2_a.unidades", "square");

    // The click left the cursor on the spot.
    fireEvent.keyDown(window, { key: "Enter" });

    expect(spot("square")).toHaveAttribute("data-piece", "");
    expect(
      within(spot("square")).getByText(puzzle?.dropHint ?? ""),
    ).toBeInTheDocument();
  });

  it("draws the spots and the shapes in the order of the session", () => {
    window.sessionStorage.setItem(SESSION_KEY, OTHER_ORDER);
    renderAmbiguity([A, B]);

    const spots = screen.getAllByTestId(/^spot-/);
    expect(spots.map((el) => el.dataset.testid)).toEqual([
      "spot-square",
      "spot-circle",
      "spot-triangle",
    ]);
    const drawn = screen.getAllByTestId(/^shape-/);
    expect(drawn.map((el) => el.dataset.testid)).toEqual([
      "shape-square",
      "shape-circle",
      "shape-triangle",
    ]);
  });
});
