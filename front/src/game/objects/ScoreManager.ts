import * as Phaser from "phaser";
import { ScoringEvents } from "../constants/ScoringEvents";
import type {
  FloorScore,
  IsoTimestamp,
  ScoringEventRecord,
  ScoringPayload,
  ScoringRatingPTBR,
} from "../types/ScoringTypes";

export interface ScoreManagerOptions {
  levelId: string;
  /** Floors with a challenge and a repair. */
  floorsTotal?: number;
  /** Floors with only a repair, like the supervision on floor 4. */
  repairOnlyFloorsTotal?: number;
}

// Per floor: 2 quarters from the floor challenge plus 3 from its repair.
// A floor without a challenge only scores its repair.
const FLOOR_MAX_QUARTERS = 2;
const REPAIR_MAX_QUARTERS = 3;

export class ScoreManager extends Phaser.Events.EventEmitter {
  private readonly levelId: string;
  private readonly floorsTotal: number;
  private readonly repairOnlyFloorsTotal: number;

  private readonly startedAt: IsoTimestamp;
  private updatedAt: IsoTimestamp;

  private floors: FloorScore[];
  private events: ScoringEventRecord[];

  constructor(options: ScoreManagerOptions) {
    super();
    this.levelId = options.levelId;
    this.floorsTotal = options.floorsTotal ?? 3;
    this.repairOnlyFloorsTotal = options.repairOnlyFloorsTotal ?? 0;

    this.startedAt = this.nowIso();
    this.updatedAt = this.startedAt;

    this.floors = Array.from({ length: 4 }).map((_, i) => ({
      floorIndex: i,
      errors: 0,
      quartersEarned: 0 as 0 | 1 | 2,
      completedAt: null,
      repairErrors: 0,
      repairQuarters: 0 as 0 | 1 | 2 | 3,
      repairCompletedAt: null,
    }));

    this.events = [{ type: "level-started", occurredAt: this.startedAt }];
  }

  recordFloorError(floorIndex: number) {
    const floor = this.floors[floorIndex];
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
    const floor = this.floors[floorIndex];
    if (!floor) return;
    if (floor.completedAt) return;

    const quartersEarned = this.computeFloorQuarters(floor.errors);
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
    const floor = this.floors[floorIndex];
    if (!floor) return;
    if (floor.repairCompletedAt) return;

    floor.repairErrors = wrongValidations;
    floor.repairQuarters = this.computeRepairQuarters(wrongValidations);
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
    return (
      this.floorsTotal * (FLOOR_MAX_QUARTERS + REPAIR_MAX_QUARTERS) +
      this.repairOnlyFloorsTotal * REPAIR_MAX_QUARTERS
    );
  }

  private computeFloorQuarters(errors: number): 1 | 2 {
    // New: 0 errors = 2 quarters, ≥1 error = 1 quarter
    return errors === 0 ? 2 : 1;
  }

  private computeRepairQuarters(wrongValidations: number): 1 | 2 | 3 {
    if (wrongValidations === 0) return 3;
    return wrongValidations === 1 ? 2 : 1;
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
