import type { DialogueLine } from "../../shared/dialogue/speakerLine";
import type { FloorContent } from "../data/FloorContent";
import {
  guideLines,
  guideStage,
  type HologramSpot,
  portalLocked,
  spotFor,
  spotStep,
} from "./mariaGuide";

/** A line of Maria's, with the mood the test does not look at. */
function maria(text: string): DialogueLine {
  return { speaker: "sofia", mood: "neutral_calm", text };
}

describe("guideStage", () => {
  it("waits for the mission, then the puzzle, then the repair", () => {
    const at = (started: boolean, solved: boolean, repaired: boolean) =>
      guideStage({ started, solved, repaired });
    expect(at(false, false, false)).toBe("intro");
    expect(at(true, false, false)).toBe("puzzle");
    expect(at(true, true, false)).toBe("repair");
    expect(at(true, true, true)).toBe("done");
  });
});

describe("spotStep", () => {
  it("reads the Tiled step property", () => {
    expect(spotStep("puzzle")).toBe("puzzle");
    expect(spotStep("repair")).toBe("repair");
    expect(spotStep(undefined)).toBeUndefined();
    expect(spotStep("other")).toBeUndefined();
  });
});

describe("spotFor", () => {
  const puzzle: HologramSpot = { name: "HS_P", x: 0, y: 0, step: "puzzle" };
  const repair: HologramSpot = { name: "HS_R", x: 1, y: 0, step: "repair" };
  const byCh1: HologramSpot = { ...repair, name: "HS_CH_1", charger: "CH_1" };
  const byCh2: HologramSpot = { ...repair, name: "HS_CH_2", charger: "CH_2" };

  it("shares the puzzle spot between the intro and the puzzle", () => {
    expect(spotFor([puzzle, repair], "intro", null)).toBe(puzzle);
    expect(spotFor([puzzle, repair], "puzzle", null)).toBe(puzzle);
  });

  it("keeps the repair spot after the repair", () => {
    expect(spotFor([puzzle, repair], "repair", null)).toBe(repair);
    expect(spotFor([puzzle, repair], "done", null)).toBe(repair);
  });

  it("picks the repair spot of the docked charger", () => {
    const spots = [puzzle, byCh1, byCh2];
    expect(spotFor(spots, "repair", "CH_2")).toBe(byCh2);
    expect(spotFor(spots, "done", "CH_1")).toBe(byCh1);
  });

  it("falls back to a repair spot without a charger", () => {
    expect(spotFor([puzzle, byCh1, repair], "repair", "CH_9")).toBe(repair);
    expect(spotFor([puzzle, byCh1], "repair", "CH_9")).toBeUndefined();
  });
});

describe("guideLines", () => {
  const variant = {
    answer: "blue",
    clues: [maria("dica")],
    solvedClues: [maria("ligado")],
  };
  const content: FloorContent = {
    floor: 1,
    terminal: "PH_1",
    rubric: {
      name: "Pedido à IA",
      description: "Ajustar a temperatura e pedir com clareza.",
      challengeQuarters: 2,
      repairQuarters: 2,
    },
    repairClues: [maria("pedido")],
    repairSolvedClues: [maria("consertado")],
    variants: [variant],
  };

  it("introduces Maria before the clues of her first mission", () => {
    expect(guideLines("intro", true, content, variant, [maria("oi")])).toEqual([
      maria("oi"),
      maria("dica"),
    ]);
    expect(guideLines("intro", true, content, variant)).toEqual([
      maria("dica"),
    ]);
  });

  it("repeats the clues during the puzzle", () => {
    expect(guideLines("puzzle", false, content, variant)).toEqual([
      maria("dica"),
    ]);
  });

  it("tells once that the terminal is on, then repeats the repair clues", () => {
    expect(guideLines("repair", true, content, variant)).toEqual([
      maria("ligado"),
      maria("pedido"),
    ]);
    expect(guideLines("repair", false, content, variant)).toEqual([
      maria("pedido"),
    ]);
  });

  it("keeps the solved lines when there are no repair clues", () => {
    const { repairClues: _, ...bare } = content;
    expect(guideLines("repair", false, bare, variant)).toEqual([
      maria("ligado"),
    ]);
  });

  it("celebrates the repair, or repeats the repair clues without it", () => {
    expect(guideLines("done", false, content, variant)).toEqual([
      maria("consertado"),
    ]);
    const { repairSolvedClues: _, ...bare } = content;
    expect(guideLines("done", false, bare, variant)).toEqual([maria("pedido")]);
  });

  it("uses the floor's clues on a floor without a challenge", () => {
    const { variants: _, ...rest } = content;
    const open: FloorContent = { ...rest, clues: [maria("missão")] };
    expect(guideLines("intro", true, open, undefined)).toEqual([
      maria("missão"),
    ]);
    expect(guideLines("repair", true, open, undefined)).toEqual([
      maria("pedido"),
    ]);
  });

  it("tells once that the terminal of a floor without a challenge is on", () => {
    const { variants: _, ...rest } = content;
    const boss: FloorContent = {
      ...rest,
      clues: [maria("missão")],
      solvedClues: [maria("o chefe caiu")],
    };
    expect(guideLines("repair", true, boss, undefined)).toEqual([
      maria("o chefe caiu"),
      maria("pedido"),
    ]);
    expect(guideLines("repair", false, boss, undefined)).toEqual([
      maria("pedido"),
    ]);
  });
});

describe("portalLocked", () => {
  const done = new Map([
    [1, false],
    [2, true],
  ]);
  const isFloorDone = (floor: number) => done.get(floor);

  it("locks the way up from a floor with a terminal to repair", () => {
    expect(portalLocked(1, 2, isFloorDone)).toBe(true);
  });

  it("opens the way up once the terminal is repaired", () => {
    expect(portalLocked(2, 3, isFloorDone)).toBe(false);
  });

  it("never locks the way down or a floor without a puzzle", () => {
    expect(portalLocked(2, 1, isFloorDone)).toBe(false);
    expect(portalLocked(3, 4, isFloorDone)).toBe(false);
  });

  it("leaves a portal without a floor open", () => {
    expect(portalLocked(undefined, 2, isFloorDone)).toBe(false);
    expect(portalLocked(1, undefined, isFloorDone)).toBe(false);
  });
});
