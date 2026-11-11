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
    frame: read(paths.frame),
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

  it("the office terminal and the repairs share the frame and the sources", () => {
    const office = LEVEL_REGISTRY.office?.data.aiChat;
    const archive = LEVEL_REGISTRY.level_01?.data.repairs;
    expect(office?.frame).toBe(archive?.frame);
    expect(office?.sources).toBe(archive?.sources);
  });

  it("the archive verifies the draft Sof-IA writes in the office", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const chatPath = LEVEL_REGISTRY.office?.data.aiChat?.chat ?? "";
    const chat = JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", chatPath), "utf8"),
    ) as { draft: string[] };

    expect(result.content.verification.segments.map((s) => s.text)).toEqual(
      chat.draft,
    );
  });

  it("the prompt has one right block per field, and four distractors", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const { prompt } = result.content;

    expect(prompt.zoneCapacity).toBe(1);
    for (const category of prompt.categories) {
      expect(
        prompt.blocks.filter((b) => b.category === category.id),
      ).toHaveLength(1);
    }
    const distractors = prompt.blocks.filter((b) => b.why !== undefined);
    expect(distractors).toHaveLength(4);
  });

  it("the grounding targets are the sources, plus no evidence", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const { grounding, sources } = result.content;

    expect(grounding.targets.map((t) => t.id)).toEqual([
      ...sources.map((s) => s.id),
      "nenhuma",
    ]);
    expect(grounding.claims).toHaveLength(4);
  });

  it("the verification has one CONFERE, two CONTESTAR and one SEM EVIDÊNCIA segment", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const verdicts = result.content.verification.segments.map((s) => s.verdict);

    expect(verdicts.filter((v) => v === "confere")).toHaveLength(1);
    expect(verdicts.filter((v) => v === "contestar")).toHaveLength(2);
    expect(verdicts.filter((v) => v === "sem-evidencia")).toHaveLength(1);
  });

  it("each sourced claim and flawed segment names the record behind it", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const { grounding, verification, sources } = result.content;
    const code = (id: string) => sources.find((s) => s.id === id)?.code;

    for (const claim of grounding.claims) {
      if (claim.answer === "nenhuma") continue;
      expect(claim.why).toContain(code(claim.answer));
    }
    for (const segment of verification.segments) {
      for (const key of segment.evidence) {
        expect(segment.explanation).toContain(code(key.split("-")[0] ?? ""));
      }
    }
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

  it.each([
    ["both a category and a why", { category: "objetivo", why: "porque" }],
    ["neither a category nor a why", {}],
  ])("rejects a prompt block with %s", (_, fields) => {
    const raw = loadLevelRepairs("level_01");
    const prompt = raw.prompt as { blocks: Record<string, unknown>[] };
    const [first, ...rest] = prompt.blocks;
    const { category: _category, why: _why, ...base } = first ?? {};
    const result = parseRepairContent({
      ...raw,
      prompt: { ...prompt, blocks: [{ ...base, ...fields }, ...rest] },
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a field without its right block", () => {
    const raw = loadLevelRepairs("level_01");
    const prompt = raw.prompt as { blocks: { category?: string }[] };
    const result = parseRepairContent({
      ...raw,
      prompt: {
        ...prompt,
        blocks: prompt.blocks.filter((b) => b.category !== "formato"),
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
