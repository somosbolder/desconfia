import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseContextBlocks } from "./ContextBlockContent";
import { LEVEL_REGISTRY } from "./LevelConfig";

function loadContextBlocks(levelId: string): unknown {
  const path = LEVEL_REGISTRY[levelId]?.data.contextBlocks;
  if (!path) throw new Error(`${levelId} has no context blocks`);
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

const BLOCK = {
  id: "A",
  x: 10,
  y: 20,
  title: "Prioridades de religamento",
  date: "17/11, 21h40",
  theme: "Serviços essenciais",
  weight: 1,
};

describe("parseContextBlocks", () => {
  it("accepts the context blocks of level_02", () => {
    const result = parseContextBlocks(loadContextBlocks("level_02"));
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it("gives a block without snippets an empty list", () => {
    const result = parseContextBlocks({
      blocks: [BLOCK],
    });
    expect(result.ok && result.content.blocks[0]?.snippets).toEqual([]);
  });

  it("refuses two blocks with the same id", () => {
    const result = parseContextBlocks({
      blocks: [BLOCK, { ...BLOCK, x: 30 }],
    });
    expect(result.ok).toBe(false);
  });

  it("keeps each snippet's id, label and text", () => {
    const snippet = { id: "A.log", label: "LOG.txt", text: "Falha às 12h14." };
    const result = parseContextBlocks({
      blocks: [{ ...BLOCK, snippets: [snippet] }],
    });
    expect(result.ok && result.content.blocks[0]?.snippets).toEqual([snippet]);
  });

  it("refuses a snippet that is only text", () => {
    const result = parseContextBlocks({
      blocks: [{ ...BLOCK, snippets: ["Falha às 12h14."] }],
    });
    expect(result.ok).toBe(false);
  });

  it("refuses two snippets with the same id, even in different blocks", () => {
    const snippets = [{ id: "dup", text: "Um trecho." }];
    const result = parseContextBlocks({
      blocks: [
        { ...BLOCK, snippets },
        { ...BLOCK, id: "B", snippets },
      ],
    });
    expect(result.ok).toBe(false);
  });

  it("refuses a block without weight", () => {
    const { weight: _weight, ...noWeight } = BLOCK;
    const result = parseContextBlocks({
      blocks: [noWeight],
    });
    expect(result.ok).toBe(false);
  });
});
