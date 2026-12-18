import type { DialogueLine } from "../../shared/dialogue/speakerLine";
import type { FloorContent, FloorVariant } from "../data/FloorContent";

/**
 * Where a floor stands for Maria. "intro" waits for her to hand the mission
 * out, "puzzle" for the switch or charger, "repair" for the terminal's
 * repair, and "done" once the terminal is repaired.
 */
export type GuideStage = "intro" | "puzzle" | "repair" | "done";

export function guideStage(progress: {
  started: boolean;
  solved: boolean;
  repaired: boolean;
}): GuideStage {
  if (progress.repaired) return "done";
  if (progress.solved) return "repair";
  return progress.started ? "puzzle" : "intro";
}

/** The step of a `HologramSpot` from its Tiled `step` property. */
export type SpotStep = "puzzle" | "repair";

export function spotStep(step: unknown): SpotStep | undefined {
  return step === "puzzle" || step === "repair" ? step : undefined;
}

export interface HologramSpot {
  /** Tiled name, reported as the clue id. */
  name: string;
  x: number;
  y: number;
  step: SpotStep;
  /** Tiled name of the charger a repair spot stands by, on a charger floor. */
  charger?: string;
}

/**
 * The spot of a floor for a stage. The intro and the puzzle share the
 * puzzle spot, and the repair and done stages share the repair spot. With
 * a docked charger, the repair spot of that charger wins over one without
 * a charger.
 */
export function spotFor(
  spots: readonly HologramSpot[],
  stage: GuideStage,
  dockedCharger: string | null,
): HologramSpot | undefined {
  if (stage === "intro" || stage === "puzzle") {
    return spots.find((spot) => spot.step === "puzzle");
  }
  const repairSpots = spots.filter((spot) => spot.step === "repair");
  return (
    repairSpots.find(
      (spot) => dockedCharger !== null && spot.charger === dockedCharger,
    ) ?? repairSpots.find((spot) => spot.charger === undefined)
  );
}

/**
 * What Maria says for a stage. `news` is true until the player talks to
 * her at the stage, so the lines that tell what just happened play once.
 * `introLines` is her presentation, said before her first mission only.
 * A floor without a challenge has no variant and uses the floor's clues
 * and solved clues.
 */
export function guideLines(
  stage: GuideStage,
  news: boolean,
  content: FloorContent,
  variant: FloorVariant | undefined,
  introLines: readonly DialogueLine[] = [],
): DialogueLine[] {
  const clues = variant?.clues ?? content.clues ?? [];
  const solvedClues = variant?.solvedClues ?? content.solvedClues ?? [];
  switch (stage) {
    case "intro":
      return [...introLines, ...clues];
    case "puzzle":
      return clues;
    case "repair": {
      const repairClues = content.repairClues ?? [];
      const solved = news ? solvedClues : [];
      const lines = [...solved, ...repairClues];
      return lines.length > 0 ? lines : solvedClues;
    }
    case "done":
      return content.repairSolvedClues ?? content.repairClues ?? [];
  }
}

/**
 * A portal up is locked while the floor it leaves has a terminal still to
 * repair. Going down, or between floors without a puzzle, is always open.
 */
export function portalLocked(
  fromFloor: number | undefined,
  toFloor: number | undefined,
  isFloorDone: (floor: number) => boolean | undefined,
): boolean {
  if (fromFloor === undefined || toFloor === undefined) return false;
  if (toFloor <= fromFloor) return false;
  return isFloorDone(fromFloor) === false;
}
