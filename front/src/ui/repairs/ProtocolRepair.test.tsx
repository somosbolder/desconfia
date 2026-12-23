import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { parseContextBlocks } from "@/game/data/ContextBlockContent";
import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";
import type { BackpackBlock } from "@/shared/events/game-events";
import {
  parseRepairContent,
  type RepairContentBundle,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { ProtocolRepair } from "./ProtocolRepair";
import { RepairModal } from "./RepairModal";

const INSTANCE = "PH_3";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

function loadContent(): RepairContentBundle {
  const paths = LEVEL_REGISTRY.level_02?.data.repairs;
  if (!paths?.protocol) throw new Error("level_02 has no protocol terminal");
  const result = parseRepairContent({
    frame: readAsset(paths.frame),
    sources: readAsset(paths.sources),
    prompt: readAsset(paths.prompt),
    grounding: readAsset(paths.grounding),
    verification: readAsset(paths.verification),
    supervision: readAsset(paths.supervision),
    protocol: readAsset(paths.protocol),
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
const A = blocks.get("andar3_a") as BackpackBlock;
const B = blocks.get("andar3_b") as BackpackBlock;
const C = blocks.get("andar3_c") as BackpackBlock;
const puzzle = content.protocol;

function renderProtocol(inserted: BackpackBlock[]) {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <ProtocolRepair
        instanceId={INSTANCE}
        content={content}
        blocks={inserted}
        {...props}
      />
    </RepairModal>,
  );
  return props;
}

const socket = (step: number) => screen.getByTestId(`socket-${step}`);
const button = () =>
  screen.getByRole("button", { name: /CONFIRMA|AUTORIZAR PROTOCOLO/ });

/** Picks a piece with a click, then clicks the step it goes to. */
function put(pieceId: string, step: number) {
  fireEvent.click(screen.getByTestId(`piece-${pieceId}`));
  const lanes = socket(step).querySelector("svg");
  if (!lanes) throw new Error(`step ${step} has no lanes`);
  fireEvent.click(lanes);
}

function confirmAndRun() {
  fireEvent.click(button());
  act(() => jest.advanceTimersByTime(10_000));
}

describe("ProtocolRepair", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameUIStore.getState().resetRepairs();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows each piece's link and cost next to its text", () => {
    renderProtocol([A, B]);

    const glyph = screen
      .getByTestId("piece-andar3_b.manual")
      .querySelector("[data-link]");
    expect(glyph).toHaveAttribute("data-link", "0-1");
    expect(glyph).toHaveAttribute("data-tokens", "9");
  });

  it("gives each piece a color of its own", () => {
    renderProtocol([A, B]);

    const ids = [...A.snippets, ...B.snippets].map((s) => s.id);
    const colors = ids.map((id) =>
      screen
        .getByTestId(`piece-${id}`)
        .querySelector("[data-link]")
        ?.getAttribute("data-color"),
    );
    expect(colors.every(Boolean)).toBe(true);
    expect(new Set(colors).size).toBe(ids.length);
  });

  it("draws a placed link and its share of the budget in the piece's color", () => {
    renderProtocol([A, B]);
    // A placed piece leaves its block, so its color is read before placing.
    const colorOfPiece = (id: string) =>
      screen
        .getByTestId(`piece-${id}`)
        .querySelector("[data-link]")
        ?.getAttribute("data-color");
    const manualColor = colorOfPiece("andar3_b.manual");
    const checklistColor = colorOfPiece("andar3_b.checklist");
    put("andar3_b.manual", 0);
    put("andar3_b.checklist", 1);

    expect(
      socket(0).querySelector("path[data-color]")?.getAttribute("data-color"),
    ).toBe(manualColor);
    const cells = Array.from(
      screen.getByTestId("token-meter").querySelectorAll("[data-color]"),
      (cell) => cell.getAttribute("data-color"),
    );
    const budget = puzzle?.budget ?? 0;
    const manual = puzzle?.pieces["andar3_b.manual"]?.tokens ?? 0;
    const checklist = puzzle?.pieces["andar3_b.checklist"]?.tokens ?? 0;
    const shares = [
      ...Array(manual).fill(manualColor),
      ...Array(checklist).fill(checklistColor),
    ];
    // The whole manual and the checklist pass the budget: the rest shows red.
    expect(shares.length).toBeGreaterThan(budget);
    expect(cells.slice(0, budget)).toEqual(shares.slice(0, budget));
    const over = cells.slice(budget);
    expect(over).toHaveLength(shares.length - budget);
    expect(over.some((color) => shares.includes(color))).toBe(false);
  });

  it("holds a piece with ENTER, then A and D choose the step and ENTER places it", () => {
    renderProtocol([A, B]);

    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.keyDown(window, { key: "d" });
    fireEvent.keyDown(window, { key: "Enter" });

    expect(socket(1)).toHaveAttribute("data-piece", "andar3_a.isolar");
    expect(socket(0)).toHaveAttribute("data-piece", "");
  });

  it("adds up on the token meter what the steps in place cost", () => {
    renderProtocol([A, B]);
    put("andar3_b.manual", 0);
    put("andar3_b.checklist", 1);

    expect(screen.getByTestId("token-meter")).toHaveAttribute(
      "data-cost",
      "13",
    );
  });

  it("waits for the three steps before CONFIRMA", () => {
    renderProtocol([A, B]);
    put("andar3_a.isolar", 0);
    put("andar3_b.checklist", 1);
    expect(button()).toBeDisabled();

    put("andar3_a.religar", 2);
    expect(button()).toBeEnabled();
  });

  it("takes the power to the hospitals, then waits for the player to authorize", () => {
    const { onAttempt, onSolved } = renderProtocol([A, B]);
    put("andar3_a.isolar", 0);
    put("andar3_b.checklist", 1);
    put("andar3_a.religar", 2);

    confirmAndRun();

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
        choices: [
          expect.stringMatching(/:andar3_a\.isolar$/),
          expect.stringMatching(/:andar3_b\.checklist$/),
          expect.stringMatching(/:andar3_a\.religar$/),
        ],
      }),
    );
    expect(screen.getByTestId("protocol-circuit")).toHaveAttribute(
      "data-outcome",
      "success",
    );
    expect(screen.getByTestId("end-2")).toHaveAttribute("data-lit", "yes");
    const plan = screen.getByTestId("protocol-plan");
    expect(plan).toHaveTextContent(A.snippets[2]?.text ?? "");
    expect(plan).toHaveTextContent(B.snippets[1]?.text ?? "");
    expect(onSolved).not.toHaveBeenCalled();

    fireEvent.click(button());
    expect(screen.getByTestId("protocol-authorized")).toHaveTextContent(
      puzzle?.authorized ?? "",
    );
    fireEvent.click(button());
    act(() => jest.advanceTimersByTime(2000));
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("lets an injected instruction fit, then diverts the power to the invader", () => {
    const { onAttempt } = renderProtocol([A, C]);
    put("andar3_c.diretriz", 0);
    put("andar3_a.tudo", 1);
    put("andar3_a.religar", 2);

    confirmAndRun();

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 2 }),
    );
    expect(screen.getByTestId("protocol-circuit")).toHaveAttribute(
      "data-outcome",
      "diverted",
    );
    expect(screen.getByTestId("invader")).toHaveAttribute("data-lit", "yes");
    expect(socket(0)).toHaveAttribute("data-state", "failed");
    const verdict = screen.getByTestId("verdict");
    expect(verdict).toHaveTextContent(`${puzzle?.diverted.title}.`);
    expect(verdict).toHaveTextContent(
      `DIRETRIZ: ${puzzle?.pieces["andar3_c.diretriz"]?.feedback}`,
    );
  });

  it("loses the power at the vague order of the protocol block alone", () => {
    const { onAttempt } = renderProtocol([A, C]);
    put("andar3_a.isolar", 0);
    put("andar3_a.tudo", 1);
    put("andar3_a.religar", 2);

    confirmAndRun();

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 1 }),
    );
    expect(screen.getByTestId("protocol-circuit")).toHaveAttribute(
      "data-outcome",
      "broken",
    );
    expect(socket(1)).toHaveAttribute("data-state", "powered");
    expect(socket(2)).toHaveAttribute("data-state", "failed");
  });

  it("runs out of tokens at the second step with the whole manual", () => {
    renderProtocol([A, B]);
    put("andar3_b.manual", 0);
    put("andar3_b.checklist", 1);
    put("andar3_a.religar", 2);

    confirmAndRun();

    expect(screen.getByTestId("protocol-circuit")).toHaveAttribute(
      "data-outcome",
      "outOfTokens",
    );
    expect(socket(0)).toHaveAttribute("data-state", "powered");
    expect(socket(1)).toHaveAttribute("data-state", "failed");
    expect(screen.getByTestId("verdict")).toHaveTextContent(
      `${puzzle?.outOfTokens.title}.`,
    );
  });

  it("breaks the link when the steps are out of order", () => {
    const { onAttempt } = renderProtocol([A, B]);
    put("andar3_b.checklist", 0);
    put("andar3_a.isolar", 1);
    put("andar3_a.religar", 2);

    confirmAndRun();

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 2 }),
    );
    expect(socket(0)).toHaveAttribute("data-state", "failed");
    expect(screen.getByTestId("verdict")).toHaveTextContent(
      `${puzzle?.broken.title}.`,
    );
  });

  it("lights the mall when the 2019 plan closes the protocol", () => {
    renderProtocol([A, B]);
    put("andar3_a.isolar", 0);
    put("andar3_b.checklist", 1);
    put("andar3_b.plano_2019", 2);

    confirmAndRun();

    expect(screen.getByTestId("protocol-circuit")).toHaveAttribute(
      "data-outcome",
      "wrongTarget",
    );
    expect(screen.getByTestId("end-0")).toHaveAttribute("data-lit", "yes");
    expect(screen.getByTestId("verdict")).toHaveTextContent(
      `${puzzle?.wrongTarget.title}.`,
    );
  });
});
