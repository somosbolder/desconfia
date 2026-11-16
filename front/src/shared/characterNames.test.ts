import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { MissionRegistry } from "@/game/data/MissionRegistry";

// Fase 1 names its characters Sof-IA, Marli and Rodrigo. The AI was once
// Maria or NexIA, the manager Rafael and the player Mari.
const OBSOLETE_NAMES = /\b(Maria|NexIA|Rafael|Mari)\b/;

const DATA_DIR = join(__dirname, "../../public/assets/data");

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return jsonFiles(path);
    return name.endsWith(".json") ? [path] : [];
  });
}

/** Every string in a parsed JSON value. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(strings);
  }
  return [];
}

describe("character names", () => {
  it.each(
    jsonFiles(DATA_DIR).map((path) => [path.slice(DATA_DIR.length)]),
  )("%s uses no obsolete name", (relative) => {
    const data = JSON.parse(readFileSync(join(DATA_DIR, relative), "utf8"));
    for (const text of strings(data)) {
      expect(text).not.toMatch(OBSOLETE_NAMES);
    }
  });

  it("the mission steps use no obsolete name", () => {
    for (const mission of Object.values(MissionRegistry)) {
      expect(mission.title).not.toMatch(OBSOLETE_NAMES);
      for (const step of mission.steps) {
        expect(step.text).not.toMatch(OBSOLETE_NAMES);
      }
    }
  });
});
