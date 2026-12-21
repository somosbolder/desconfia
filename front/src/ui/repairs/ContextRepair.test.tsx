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

import { ContextRepair } from "./ContextRepair";
import { RepairModal } from "./RepairModal";

const INSTANCE = "PH_1";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

function loadContent(): RepairContentBundle {
  const paths = LEVEL_REGISTRY.level_02?.data.repairs;
  if (!paths?.context) throw new Error("level_02 has no context terminal");
  const result = parseRepairContent({
    frame: readAsset(paths.frame),
    sources: readAsset(paths.sources),
    prompt: readAsset(paths.prompt),
    grounding: readAsset(paths.grounding),
    verification: readAsset(paths.verification),
    supervision: readAsset(paths.supervision),
    context: readAsset(paths.context),
  });
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

/** The level's blocks as the game hands them to a terminal. */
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
const A = blocks.get("andar1_a") as BackpackBlock;
const B = blocks.get("andar1_b") as BackpackBlock;
const puzzle = content.context;

function renderContext(inserted: BackpackBlock[]) {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <ContextRepair
        instanceId={INSTANCE}
        content={content}
        blocks={inserted}
        {...props}
      />
    </RepairModal>,
  );
  return props;
}

const key = (k: string) => fireEvent.keyDown(window, { key: k });
const gauge = () => screen.getByTestId("context-gauge");
const tray = () => screen.getByTestId("context-tray");
const button = () => screen.getByRole("button", { name: /CONFIRMA|CONCLUIR/ });

/** ENTER on the first piece of each line of block A, top to bottom. */
function placeAllOfA() {
  key("Enter");
  key("s");
  key("Enter");
  key("s");
  key("Enter");
}

/** Runs the pour of the bars to its end. */
function pour() {
  act(() => jest.advanceTimersByTime(10_000));
}

describe("ContextRepair", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameUIStore.getState().resetRepairs();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("draws each piece's size as a bar under its text", () => {
    renderContext([A, B]);

    const log = screen.getByTestId("piece-andar1_a.log_12h14");
    expect(log.querySelector("[data-units]")).toHaveAttribute(
      "data-units",
      "8",
    );
    const copy = screen.getByTestId("piece-andar1_b.log_12h23_copia");
    expect(copy.querySelector("[data-units]")).toHaveAttribute(
      "data-units",
      "4",
    );
  });

  it("gives each piece a color of its own", () => {
    renderContext([A, B]);

    const colors = Object.keys(puzzle?.pieces ?? {})
      .filter((id) => !id.startsWith("andar1_c."))
      .map((id) =>
        screen
          .getByTestId(`piece-${id}`)
          .querySelector("[data-color]")
          ?.getAttribute("data-color"),
      );
    expect(colors).toHaveLength(6);
    expect(new Set(colors).size).toBe(6);
  });

  it("pours each piece into the gauge in the color of its bar", () => {
    renderContext([A, B]);
    placeAllOfA();
    const bars = Array.from(tray().querySelectorAll("[data-units]"));

    fireEvent.click(button());
    pour();

    const answer = ["log_12h14", "log_12h23", "alerta_hospitais"];
    expect(
      answer.map((id) =>
        screen
          .getByTestId(`context-segment-andar1_a.${id}`)
          .getAttribute("data-color"),
      ),
    ).toEqual(bars.map((bar) => bar.getAttribute("data-color")));
  });

  it("keeps the gauge empty until CONFIRMA", () => {
    renderContext([A, B]);
    placeAllOfA();

    expect(within(tray()).getAllByRole("button")).toHaveLength(3);
    expect(gauge()).toHaveAttribute("data-fill", "empty");
  });

  it("solves with the three pieces of A, which fill the window to the brim", () => {
    const { onAttempt, onSolved } = renderContext([A, B]);
    placeAllOfA();

    fireEvent.click(button());
    expect(onAttempt).toHaveBeenCalledWith({ correct: true, wrongCount: 0 });
    pour();

    expect(gauge()).toHaveAttribute("data-fill", "exact");
    expect(screen.getByTestId("verdict")).toHaveTextContent(
      `${puzzle?.success.title}.`,
    );
    expect(button()).toHaveTextContent("CONCLUIR");
    key("Enter");
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("leaves a gap with two pieces, and does not name the missing one", () => {
    const { onAttempt } = renderContext([A, B]);
    key("Enter");
    key("s");
    key("Enter");

    fireEvent.click(button());
    pour();

    expect(onAttempt).toHaveBeenCalledWith({ correct: false, wrongCount: 1 });
    expect(gauge()).toHaveAttribute("data-fill", "under");
    expect(screen.getByTestId("context-gap")).toBeInTheDocument();
    const verdict = screen.getByTestId("verdict");
    expect(verdict).toHaveTextContent(`${puzzle?.under.title}.`);
    expect(verdict).not.toHaveTextContent("ALERTA_HOSPITAIS.log");
  });

  it("spills over with the copy on top, and Sof-IA explains the copy", () => {
    const { onAttempt } = renderContext([A, B]);
    placeAllOfA();
    fireEvent.click(screen.getByTestId("piece-andar1_b.log_12h23_copia"));

    fireEvent.click(button());
    pour();

    expect(onAttempt).toHaveBeenCalledWith({ correct: false, wrongCount: 1 });
    expect(gauge()).toHaveAttribute("data-fill", "over");
    expect(gauge()).toHaveAttribute("data-total", "29");
    expect(screen.getByTestId("context-overflow")).toBeInTheDocument();
    const verdict = screen.getByTestId("verdict");
    expect(verdict).toHaveTextContent(`${puzzle?.over.title}.`);
    expect(verdict).toHaveTextContent(
      `LOG_12H23_COPIA.txt: ${
        puzzle?.pieces["andar1_b.log_12h23_copia"]?.feedback
      }`,
    );
  });

  it("keeps the tray in the order of arrival, and a chip goes back with ENTER", () => {
    renderContext([A, B]);
    key("d");
    key("Enter");
    key("a");
    key("Enter");

    const chips = within(tray()).getAllByRole("button");
    expect(chips.map((c) => c.getAttribute("data-testid"))).toEqual([
      "placed-andar1_b.topologia_rede",
      "placed-andar1_a.log_12h14",
    ]);

    // The cursor sits beside the last piece placed. Down to the tray, then
    // its first chip.
    key("s");
    key("s");
    key("Enter");
    expect(
      within(tray())
        .getAllByRole("button")
        .map((c) => c.getAttribute("data-testid")),
    ).toEqual(["placed-andar1_a.log_12h14"]);
  });
});
