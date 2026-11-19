import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseContextBlocks } from "@/game/data/ContextBlockContent";
import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";

import { contextPuzzleSchema, fillGauge } from "./context";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

const level = LEVEL_REGISTRY.level_02?.data;
const puzzle = contextPuzzleSchema.parse(
  readAsset(level?.repairs?.context ?? ""),
);
const parsedBlocks = parseContextBlocks(readAsset(level?.contextBlocks ?? ""));
if (!parsedBlocks.ok) throw new Error(parsedBlocks.errors.join("\n"));
const blocks = parsedBlocks.content.blocks.filter((b) =>
  puzzle.blocks.includes(b.id),
);

/** Every subset of a list, the empty one included. */
function subsets<T>(items: readonly T[]): T[][] {
  const all: T[][] = [[]];
  for (const item of items) {
    for (const subset of all.slice()) all.push([...subset, item]);
  }
  return all;
}

describe("fillGauge", () => {
  it("fills the window exactly when the bars add up to its size", () => {
    expect(fillGauge([8, 8, 9], 25)).toEqual({ total: 25, fill: "exact" });
  });

  it("leaves a gap when they fall short", () => {
    expect(fillGauge([8, 8], 25)).toEqual({ total: 16, fill: "under" });
    expect(fillGauge([], 25)).toEqual({ total: 0, fill: "under" });
  });

  it("spills over when they pass it", () => {
    expect(fillGauge([8, 8, 9, 4], 25)).toEqual({ total: 29, fill: "over" });
  });
});

describe("the context gauge of level_02", () => {
  it("names each piece after its block", () => {
    for (const block of blocks) {
      for (const snippet of block.snippets) {
        expect(snippet.id.startsWith(`${block.id}.`)).toBe(true);
      }
    }
  });

  it("fills the window with the three pieces of the answer", () => {
    const answer = blocks.find((b) => b.id === puzzle.answer);
    const units = (answer?.snippets ?? []).map(
      (s) => puzzle.pieces[s.id]?.units ?? 0,
    );
    expect(fillGauge(units, puzzle.capacity).fill).toBe("exact");
  });

  it("fills it with no other mix of pieces from any two blocks", () => {
    const answer = blocks
      .find((b) => b.id === puzzle.answer)
      ?.snippets.map((s) => s.id)
      .sort();
    for (const first of blocks) {
      for (const second of blocks) {
        if (second.id < first.id) continue;
        const ids = [
          ...new Set([...first.snippets, ...second.snippets].map((s) => s.id)),
        ];
        for (const mix of subsets(ids)) {
          const units = mix.map((id) => puzzle.pieces[id]?.units ?? 0);
          if (fillGauge(units, puzzle.capacity).fill !== "exact") continue;
          expect([...mix].sort()).toEqual(answer);
        }
      }
    }
  });
});
