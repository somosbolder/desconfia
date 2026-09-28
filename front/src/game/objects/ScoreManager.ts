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
  floorsTotal?: number;
}

export class ScoreManager extends Phaser.Events.EventEmitter {
  private readonly levelId: string;
  private readonly floorsTotal: number;

  private readonly startedAt: IsoTimestamp;
  private updatedAt: IsoTimestamp;

  private floors: FloorScore[];
  private events: ScoringEventRecord[];

  constructor(options: ScoreManagerOptions) {
    super();
    this.levelId = options.levelId;
    this.floorsTotal = options.floorsTotal ?? 3;

    this.startedAt = this.nowIso();
    this.updatedAt = this.startedAt;

    this.floors = Array.from({ length: 4 }).map((_, i) => ({
      floorIndex: i,
      errors: 0,
      quartersEarned: 0 as 0 | 1 | 2,
      completedAt: null,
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

  getLevelId(): string {
    return this.levelId;
  }

  getMaxStars(): number {
    // 2 quarters per floor
    return (this.floorsTotal * 2) / 4;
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
      (sum, floorScore) => sum + (floorScore.quartersEarned || 0),
      0,
    );
    return Math.max(0, floorsQuarters);
  }

  private computeFloorQuarters(errors: number): 1 | 2 {
    // New: 0 errors = 2 quarters, ≥1 error = 1 quarter
    return errors === 0 ? 2 : 1;
  }

  private computeRating(totalQuarters: number): ScoringRatingPTBR {
    const maxQuarters = this.floorsTotal * 2;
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
