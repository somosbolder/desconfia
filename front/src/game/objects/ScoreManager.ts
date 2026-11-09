import * as Phaser from "phaser";
import type { LevelResult } from "../../shared/events/game-events";
import { ScoringEvents } from "../constants/ScoringEvents";
import type {
  FloorScore,
  IsoTimestamp,
  ScoringEventRecord,
  ScoringPayload,
  ScoringRatingPTBR,
} from "../types/ScoringTypes";

/** What one floor is worth, from the rubric in the floor's JSON. */
export interface FloorRubric {
  /** 0-based, as FloorPuzzleSystem reports the floor. */
  floorIndex: number;
  /** Rubric dimension the floor scores, shown on the result panel. */
  name: string;
  /** What the floor assessed, shown under the name. */
  description: string;
  /** Quarters of the floor challenge without errors, 0 on a floor without one. */
  challengeQuarters: number;
  /** Quarters of the floor's repair terminal without wrong validations. */
  repairQuarters: number;
}

export interface ScoreManagerOptions {
  levelId: string;
  /** One entry per floor. A level without floors, like the office, scores nothing. */
  floors?: FloorRubric[];
}

// The rubric has 100 points over 20 quarters.
const POINTS_PER_QUARTER = 5;

/**
 * A part done without errors earns its max. Each error costs a quarter,
 * down to 1 for finishing it.
 */
function quartersFor(max: number, errors: number): number {
  return max === 0 ? 0 : Math.max(1, max - errors);
}

export class ScoreManager extends Phaser.Events.EventEmitter {
  private readonly levelId: string;
  /** Sorted by floor, in step with `floors`. */
  private readonly rubric: FloorRubric[];

  private readonly startedAt: IsoTimestamp;
  private updatedAt: IsoTimestamp;

  private floors: FloorScore[];
  private events: ScoringEventRecord[];

  constructor(options: ScoreManagerOptions) {
    super();
    this.levelId = options.levelId;
    this.rubric = [...(options.floors ?? [])].sort(
      (a, b) => a.floorIndex - b.floorIndex,
    );

    this.startedAt = this.nowIso();
    this.updatedAt = this.startedAt;

    this.floors = this.rubric.map(({ floorIndex }) => ({
      floorIndex,
      errors: 0,
      quartersEarned: 0,
      completedAt: null,
      repairErrors: 0,
      repairQuarters: 0,
      repairCompletedAt: null,
    }));

    this.events = [{ type: "level-started", occurredAt: this.startedAt }];
  }

  recordFloorError(floorIndex: number) {
    const floor = this.floorAt(floorIndex)?.score;
    if (!floor) return;
    if (floor.completedAt) return;

    floor.errors += 1;
    const occurredAt = this.touch();
    this.events.push({ type: "floor-error", floorIndex, occurredAt });

    const payload = this.getPayload();
    this.emit(ScoringEvents.FLOOR_ERROR_RECORDED, {
      floorIndex,
      errors: floor.errors,
      payload,
    });
    this.emit(ScoringEvents.SCORE_UPDATED, payload);
  }

  completeFloor(floorIndex: number) {
    const at = this.floorAt(floorIndex);
    if (!at) return;
    const { score: floor, rubric } = at;
    if (floor.completedAt) return;

    const quartersEarned = quartersFor(rubric.challengeQuarters, floor.errors);
    floor.quartersEarned = quartersEarned;
    floor.completedAt = this.touch();

    this.events.push({
      type: "floor-completed",
      floorIndex,
      errors: floor.errors,
      quartersEarned,
      occurredAt: floor.completedAt,
    });

    const payload = this.getPayload();
    this.emit(ScoringEvents.FLOOR_COMPLETED, {
      floorIndex,
      errors: floor.errors,
      quartersEarned,
      payload,
    });
    this.emit(ScoringEvents.SCORE_UPDATED, payload);
  }

  /** Scores the floor's repair terminal by its wrong validations. */
  completeRepair(floorIndex: number, wrongValidations: number) {
    const at = this.floorAt(floorIndex);
    if (!at) return;
    const { score: floor, rubric } = at;
    if (floor.repairCompletedAt) return;

    floor.repairErrors = wrongValidations;
    floor.repairQuarters = quartersFor(rubric.repairQuarters, wrongValidations);
    floor.repairCompletedAt = this.touch();

    this.events.push({
      type: "repair-completed",
      floorIndex,
      errors: wrongValidations,
      quartersEarned: floor.repairQuarters,
      occurredAt: floor.repairCompletedAt,
    });

    this.emit(ScoringEvents.SCORE_UPDATED, this.getPayload());
  }

  getLevelId(): string {
    return this.levelId;
  }

  getMaxStars(): number {
    return this.maxQuarters() / 4;
  }

  getPayload(): ScoringPayload {
    const totalQuarters = this.computeTotalQuarters();
    return {
      levelId: this.levelId,
      startedAt: this.startedAt,
      floors: this.floors.map((floor) => ({ ...floor })),
      totalQuarters,
      totalStars: totalQuarters / 4,
      rating: this.computeRating(totalQuarters),
      events: [...this.events],
      updatedAt: this.updatedAt,
    };
  }

  /** The rubric as the result panel shows it, in points per floor. */
  getResult(): LevelResult {
    return {
      stars: this.computeTotalQuarters() / 4,
      maxStars: this.getMaxStars(),
      rubrics: this.rubric.map((rubric, i) => {
        const floor = this.floors[i];
        const earned =
          (floor?.quartersEarned ?? 0) + (floor?.repairQuarters ?? 0);
        return {
          name: rubric.name,
          description: rubric.description,
          points: earned * POINTS_PER_QUARTER,
          maxPoints:
            (rubric.challengeQuarters + rubric.repairQuarters) *
            POINTS_PER_QUARTER,
          errors: (floor?.errors ?? 0) + (floor?.repairErrors ?? 0),
        };
      }),
    };
  }

  private floorAt(
    floorIndex: number,
  ): { score: FloorScore; rubric: FloorRubric } | undefined {
    const i = this.rubric.findIndex((r) => r.floorIndex === floorIndex);
    const score = this.floors[i];
    const rubric = this.rubric[i];
    return score && rubric ? { score, rubric } : undefined;
  }

  private computeTotalQuarters(): number {
    const floorsQuarters = this.floors.reduce(
      (sum, floorScore) =>
        sum +
        (floorScore.quartersEarned || 0) +
        (floorScore.repairQuarters || 0),
      0,
    );
    return Math.max(0, floorsQuarters);
  }

  private maxQuarters(): number {
    return this.rubric.reduce(
      (sum, floor) => sum + floor.challengeQuarters + floor.repairQuarters,
      0,
    );
  }

  private computeRating(totalQuarters: number): ScoringRatingPTBR {
    const maxQuarters = this.maxQuarters();
    const ratio = maxQuarters > 0 ? totalQuarters / maxQuarters : 0;
    if (ratio >= 1) return "perfeito";
    if (ratio >= 0.8) return "ótimo";
    if (ratio >= 0.6) return "bom";
    if (ratio >= 0.4) return "regular";
    return "mínimo";
  }

  private touch(): IsoTimestamp {
    this.updatedAt = this.nowIso();
    return this.updatedAt;
  }

  private nowIso(): IsoTimestamp {
    return new Date().toISOString();
  }
}
