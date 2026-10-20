// Scoring payload types for quarter-star based scoring.
// This is designed to be JSON-serializable (timestamps as ISO strings).

export type IsoTimestamp = string;

export type ScoringRatingPTBR =
  | "mínimo"
  | "regular"
  | "bom"
  | "ótimo"
  | "perfeito";

export interface FloorScore {
  floorIndex: number; // 0..2
  errors: number;
  quartersEarned: 0 | 1 | 2; // 0 = incomplete, 1 = completed with ≥1 error, 2 = completed with 0 errors
  completedAt: IsoTimestamp | null;
  // The floor's repair terminal, scored apart from the floor challenge.
  repairErrors: number;
  repairQuarters: 0 | 1 | 2 | 3; // 0 = unsolved, then 3 / 2 / 1 for 0 / 1 / ≥2 wrong validations
  repairCompletedAt: IsoTimestamp | null;
}

export type ScoringEventRecord =
  | { type: "level-started"; occurredAt: IsoTimestamp }
  | {
      type: "floor-error";
      floorIndex: number;
      occurredAt: IsoTimestamp;
    }
  | {
      type: "floor-completed";
      floorIndex: number;
      errors: number;
      quartersEarned: number;
      occurredAt: IsoTimestamp;
    }
  | {
      type: "repair-completed";
      floorIndex: number;
      errors: number;
      quartersEarned: number;
      occurredAt: IsoTimestamp;
    };

export interface ScoringPayload {
  levelId: string;
  startedAt: IsoTimestamp;

  floors: FloorScore[];

  totalQuarters: number; // 0..floorsTotal * 5 + repairOnlyFloorsTotal * 3
  totalStars: number; // totalQuarters / 4
  rating: ScoringRatingPTBR;

  // Detailed timeline for debugging/analytics.
  events: ScoringEventRecord[];
  updatedAt: IsoTimestamp;
}
