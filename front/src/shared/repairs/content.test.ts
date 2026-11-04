import { readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";

import { parseRepairContent, type RepairContentFiles } from "./content";

function loadLevelRepairs(levelId: string): RepairContentFiles {
  const paths = LEVEL_REGISTRY[levelId]?.data.repairs;
  if (!paths) throw new Error(`${levelId} has no repair content`);
  const read = (path: string) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    );
  return {
    sources: read(paths.sources),
    prompt: read(paths.prompt),
    grounding: read(paths.grounding),
    verification: read(paths.verification),
    supervision: read(paths.supervision),
  };
}

describe("repair content", () => {
  it("level_01 files match the schema the game and panels use", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    expect(result).toEqual(expect.objectContaining({ ok: true }));
  });

  it("every verification evidence key points to a source item", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const { sources, verification } = result.content;
    const keys = new Set(
      sources.flatMap((s) => s.items.map((_, i) => `${s.id}-${i}`)),
    );
    for (const segment of verification.segments) {
      for (const key of segment.evidence) {
        expect(keys).toContain(key);
      }
    }
  });

  it.each([
    ["sem-evidencia", ["f1-0"]],
    ["contestar", []],
    ["confere", []],
  ])("rejects a %s segment with evidence %j", (verdict, evidence) => {
    const raw = loadLevelRepairs("level_01");
    const verification = raw.verification as {
      segments: Record<string, unknown>[];
    };
    const result = parseRepairContent({
      ...raw,
      verification: {
        ...verification,
        segments: [{ ...verification.segments[0], verdict, evidence }],
      },
    });
    expect(result.ok).toBe(false);
  });

  it("the supervision's answer is one of its decisions", () => {
    const raw = loadLevelRepairs("level_01");
    const result = parseRepairContent({
      ...raw,
      supervision: { ...(raw.supervision as object), answer: "ignorar" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.startsWith("supervision:"))).toBe(
        true,
      );
    }
  });

  it("reports which file is broken instead of throwing", () => {
    const raw = loadLevelRepairs("level_01");
    const result = parseRepairContent({
      ...raw,
      prompt: { ...(raw.prompt as object), blocks: [] },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.startsWith("prompt:"))).toBe(true);
    }
  });
});
