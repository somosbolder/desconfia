import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseContextBlocks } from "@/game/data/ContextBlockContent";
import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";

import {
  BLOCK_REPAIR_KINDS,
  parseRepairContent,
  type RepairContentBundle,
  type RepairContentFiles,
} from "./content";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

function loadLevelRepairs(levelId: string): RepairContentFiles {
  const paths = LEVEL_REGISTRY[levelId]?.data.repairs;
  if (!paths) throw new Error(`${levelId} has no repair content`);
  return {
    frame: readAsset(paths.frame),
    sources: readAsset(paths.sources),
    prompt: readAsset(paths.prompt),
    grounding: readAsset(paths.grounding),
    verification: readAsset(paths.verification),
    supervision: readAsset(paths.supervision),
    ...(paths.context && { context: readAsset(paths.context) }),
    ...(paths.ambiguity && { ambiguity: readAsset(paths.ambiguity) }),
    ...(paths.protocol && { protocol: readAsset(paths.protocol) }),
  };
}

function parsedLevel(levelId: string): RepairContentBundle {
  const result = parseRepairContent(loadLevelRepairs(levelId));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

describe("repair content", () => {
  it("level_01 files match the schema the game and panels use", () => {
    const result = parseRepairContent(loadLevelRepairs("level_01"));
    expect(result).toEqual(expect.objectContaining({ ok: true }));
  });

  it.each([
    "level_01",
    "level_02",
  ])("the office terminal for %s and its repairs share the frame and the sources", (levelId) => {
    const office = LEVEL_REGISTRY.office?.data.aiChat?.[levelId];
    const archive = LEVEL_REGISTRY[levelId]?.data.repairs;
    expect(office?.frame).toBe(archive?.frame);
    expect(office?.sources).toBe(archive?.sources);
  });

  it.each([
    "level_01",
    "level_02",
  ])("the archive of %s verifies the draft Sof-IA writes in the office", (levelId) => {
    const result = parseRepairContent(loadLevelRepairs(levelId));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const chatPath = LEVEL_REGISTRY.office?.data.aiChat?.[levelId]?.chat ?? "";
    const chat = JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", chatPath), "utf8"),
    ) as { draft: { paragraphs: string[] } };

    expect(result.content.verification.segments.map((s) => s.text)).toEqual(
      chat.draft.paragraphs,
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

  it.each([
    "level_01",
    "level_02",
  ])("every %s verification evidence key points to a source item", (levelId) => {
    const result = parseRepairContent(loadLevelRepairs(levelId));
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

  it("each flawed segment of the level_02 timeline names the record behind it", () => {
    const { verification, sources } = parsedLevel("level_02");
    const code = (id: string) => sources.find((s) => s.id === id)?.code;
    for (const segment of verification.segments) {
      expect(segment.evidence.length).toBeGreaterThan(0);
      for (const key of segment.evidence) {
        expect(segment.explanation).toContain(code(key.split("-")[0] ?? ""));
      }
    }
  });

  it("the level_02 supervision skips the Verificação and names the Fase 2 terminals", () => {
    const { supervision } = parsedLevel("level_02");
    expect(JSON.stringify(supervision)).not.toMatch(/Verificação/);
    expect(supervision.chatReturn.modules).toEqual([
      "Contexto",
      "Clareza",
      "Protocolo",
    ]);
    expect(supervision.chatReturn.closing.join(" ")).toMatch(
      /contexto.*clareza.*protocolo/,
    );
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

describe("block terminals", () => {
  const level = parsedLevel("level_02");
  const blocksPath = LEVEL_REGISTRY.level_02?.data.contextBlocks ?? "";
  const parsedBlocks = parseContextBlocks(readAsset(blocksPath));
  if (!parsedBlocks.ok) throw new Error(parsedBlocks.errors.join("\n"));
  const blocks = new Map(parsedBlocks.content.blocks.map((b) => [b.id, b]));

  it("level_02 brings the three of them, and level_01 none", () => {
    for (const kind of BLOCK_REPAIR_KINDS) {
      expect(level[kind]).toBeDefined();
      expect(parsedLevel("level_01")[kind]).toBeUndefined();
    }
  });

  it("a declared file that fails to load makes the content invalid", () => {
    const result = parseRepairContent({
      ...loadLevelRepairs("level_02"),
      context: undefined,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.startsWith("context:"))).toBe(true);
    }
  });

  it("rejects an answer outside the terminal's blocks", () => {
    const raw = loadLevelRepairs("level_02");
    const result = parseRepairContent({
      ...raw,
      context: { ...(raw.context as object), answer: "andar3_a" },
    });
    expect(result.ok).toBe(false);
  });

  describe.each(BLOCK_REPAIR_KINDS)("%s", (kind) => {
    const puzzle = level[kind];
    if (!puzzle) throw new Error(`level_02 has no ${kind} terminal`);
    const snippets = puzzle.blocks.flatMap(
      (id) => blocks.get(id)?.snippets ?? [],
    );

    it("reads three blocks of context_blocks.json, with three snippets each", () => {
      for (const id of puzzle.blocks) {
        expect(blocks.get(id)?.snippets).toHaveLength(3);
      }
    });

    it("has one entry per snippet of its blocks, and none left over", () => {
      expect(Object.keys(puzzle.pieces).sort()).toEqual(
        snippets.map((s) => s.id).sort(),
      );
    });

    it("explains every piece outside the answer, and none of the answer", () => {
      for (const id of puzzle.blocks) {
        for (const snippet of blocks.get(id)?.snippets ?? []) {
          const feedback = puzzle.pieces[snippet.id]?.feedback;
          // The protocol lists its pieces. The other terminals name a block.
          const inAnswer = Array.isArray(puzzle.answer)
            ? puzzle.answer.includes(snippet.id)
            : id === puzzle.answer;
          if (inAnswer) expect(feedback).toBeUndefined();
          else expect(feedback).toEqual(expect.any(String));
        }
      }
    });

    it("keeps each snippet within two lines of its slot", () => {
      for (const snippet of snippets) {
        expect(snippet.text.length).toBeLessThanOrEqual(105);
        expect(snippet.label?.length ?? 0).toBeLessThanOrEqual(24);
      }
    });
  });
});
