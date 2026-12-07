import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { MigrationInterface } from "typeorm";

const MIGRATIONS_DIR = join(__dirname, "../../../src/core/database/migrations");

/**
 * Timestamps of the 26 gameplate migrations at e6a9165c, in the order they
 * run. They are copied as they are and never edited.
 */
export const GAMEPLATE_MIGRATIONS = [
  "1777927558352",
  "1777927558353",
  "1777927558354",
  "1778098002431",
  "1778098745000",
  "1778260203437",
  "1778260300000",
  "1778260400000",
  "1778520132998",
  "1779001000000",
  "1779010000000",
  "1780000000000",
  "1780000000001",
  "1780000000002",
  "1780000000003",
  "1780000000004",
  "1780000000005",
  "1780000000006",
  "1780000000007",
  "1780000000008",
  "1780000000009",
  "1780000000010",
  "1780000000011",
  "1780000000012",
  "1780000000013",
  "1780000000014",
];

/** Timestamps of the DesconfIA migrations that run on top of the gameplate. */
export const V1_MIGRATIONS = [
  "1794870000000",
  "1794870000001",
  "1794870000002",
  "1794870000003",
  "1794870000004",
  "1794870000005",
];

type MigrationClass = new () => MigrationInterface;

/** Migration file names, sorted the way TypeORM orders them. */
export function migrationFileNames(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".ts"))
    .sort();
}

export function migrationTimestamp(file: string): string {
  return file.split("-")[0];
}

/** Loads the migration classes whose timestamps are in `timestamps`. */
export function migrationClasses(timestamps: string[]): MigrationClass[] {
  return migrationFileNames()
    .filter((file) => timestamps.includes(migrationTimestamp(file)))
    .map((file) => {
      const module: Record<string, MigrationClass> = require(
        join(MIGRATIONS_DIR, file),
      );
      return Object.values(module)[0];
    });
}
