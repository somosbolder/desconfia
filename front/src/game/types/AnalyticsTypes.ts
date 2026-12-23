import type { RepairKind } from "@/shared/repairs/content";

/**
 * The game's PostHog events. Names follow PostHog's `object_action`, in
 * snake_case with a present-tense verb. What varies goes in a property,
 * never in the name. The tracking plan is in `docs/produto/primeira-fase.md`.
 */
export enum GameEventType {
  PROGRESSION_START = "progression_start",
  PROGRESSION_ATTEMPT = "progression_attempt",
  PROGRESSION_COMPLETE = "progression_complete",
  CLUE_OPEN = "clue_open",
  SUPERVISION_SUBMIT = "supervision_submit",
  TOKEN_COLLECT = "token_collect",
  TOKEN_SPEND = "token_spend",
  LASER_HIT = "laser_hit",
}

/** The part of the game a progression event is about. */
export type ProgressionStep = "level" | "puzzle" | "boss" | RepairKind;

/**
 * Where a progression event happens. A level has no floor. A puzzle, a
 * repair or a boss always has one.
 */
export type ProgressionWhere =
  | { level_id: string; step: "level" }
  | {
      level_id: string;
      step: Exclude<ProgressionStep, "level">;
      floor: number;
    };

export interface ProgressionAttempt {
  /** 1 on the first try at this step. */
  attempt: number;
  is_correct: boolean;
  /** Wrong items in this try, for repairs that check several at once. */
  wrong_item_count?: number;
  /**
   * Ids of the options picked in this try, or `target:option` when the
   * option goes somewhere. Never free text. Goes only to the API.
   */
  choice_ids?: readonly string[];
}

export interface ProgressionComplete {
  attempt_count?: number;
  error_count?: number;
  duration_ms?: number;
  /** Level only: the score in quarter stars, the stars and the rating. */
  score?: number;
  stars?: number;
  rating?: string;
}

export interface ClueOpen {
  level_id: string;
  floor: number;
  clue_id: string;
  /** How many times the player talked to Maria on this floor so far. */
  open_count: number;
}

export interface SupervisionSubmit {
  level_id: string;
  floor: number;
  /** The id of the option the player picked, never free text. */
  decision: string;
  is_correct: boolean;
  error_count: number;
}

export interface TokenCollect {
  level_id: string;
  /** Missing only for a token below every floor line, a map error. */
  floor?: number;
  /** The token's Tiled name, or its Tiled id when it has none. */
  token_id: string;
  /** AI tokens Marli has, this one included. */
  balance: number;
}

export interface TokenSpend {
  level_id: string;
  floor: number;
  /** Tokens the terminal costs. */
  cost: number;
  /** Tokens Sof-IA spent, never more than Marli had. */
  spent: number;
  /** AI tokens Marli has after the spend. */
  balance: number;
}

export interface LaserHit {
  level_id: string;
  /** Missing only for a hit below every floor line, a map error. */
  floor?: number;
  /** The laser's Tiled name, or its Tiled id when it has none. */
  laser_id: string;
  /** Laser hits in the level so far, this one included. */
  hit_count: number;
}
