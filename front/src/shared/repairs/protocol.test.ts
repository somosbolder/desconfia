import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseContextBlocks } from "@/game/data/ContextBlockContent";
import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";

import {
  goalLane,
  PROTOCOL_STEPS,
  type ProtocolPiece,
  protocolPuzzleSchema,
  runCircuit,
} from "./protocol";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

const level = LEVEL_REGISTRY.level_02?.data;
const raw = readAsset(level?.repairs?.protocol ?? "") as Record<
  string,
  unknown
>;
const puzzle = protocolPuzzleSchema.parse(raw);
const parsedBlocks = parseContextBlocks(readAsset(level?.contextBlocks ?? ""));
if (!parsedBlocks.ok) throw new Error(parsedBlocks.errors.join("\n"));
const blocks = parsedBlocks.content.blocks.filter((b) =>
  puzzle.blocks.includes(b.id),
);
const config = {
  budget: puzzle.budget,
  sourceLane: puzzle.source.lane,
  goalLane: goalLane(puzzle),
};

const link = (
  from: number,
  to: number,
  tokens = 1,
  divert = false,
): ProtocolPiece => ({ from, to, tokens, ...(divert && { divert }) });
const SMALL = { budget: 5, sourceLane: 0, goalLane: 2 };

/** Every ordered pick of `size` distinct items. */
function arrangements<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  return items.flatMap((item, i) =>
    arrangements(
      items.filter((_, j) => j !== i),
      size - 1,
    ).map((rest) => [item, ...rest]),
  );
}

describe("runCircuit", () => {
  it("reaches the goal through links that continue each other", () => {
    const run = runCircuit([link(0, 1), link(1, 1), link(1, 2)], SMALL);
    expect(run).toEqual({
      outcome: "success",
      crossed: 3,
      left: [4, 3, 2],
      lane: 2,
    });
  });

  it("stops at an empty step", () => {
    expect(runCircuit([link(0, 1), undefined, link(1, 2)], SMALL)).toEqual(
      expect.objectContaining({ outcome: "incomplete", crossed: 1 }),
    );
  });

  it("breaks where a link does not start on the lane the power is on", () => {
    expect(runCircuit([link(0, 1), link(2, 2), link(2, 2)], SMALL)).toEqual(
      expect.objectContaining({ outcome: "broken", crossed: 1, lane: 1 }),
    );
  });

  it("runs out where the steps cost more than the budget", () => {
    expect(
      runCircuit([link(0, 1, 3), link(1, 1, 3), link(1, 2)], SMALL),
    ).toEqual(expect.objectContaining({ outcome: "outOfTokens", crossed: 1 }));
  });

  it("diverts the power at an injected instruction, even when it fits", () => {
    expect(
      runCircuit([link(0, 1, 1, true), link(1, 1), link(1, 2)], SMALL),
    ).toEqual(expect.objectContaining({ outcome: "diverted", crossed: 0 }));
  });

  it("misses the goal when the last link ends on another lane", () => {
    expect(runCircuit([link(0, 1), link(1, 1), link(1, 0)], SMALL)).toEqual(
      expect.objectContaining({ outcome: "wrongTarget", crossed: 3, lane: 0 }),
    );
  });

  it("checks the link first, then the tokens, then the diversion", () => {
    expect(runCircuit([link(1, 1, 99, true)], SMALL).outcome).toBe("broken");
    expect(runCircuit([link(0, 1, 99, true)], SMALL).outcome).toBe(
      "outOfTokens",
    );
  });
});

describe("the protocol circuit of level_02", () => {
  it("rejects a protocol with two goals", () => {
    const ends = puzzle.ends.map((e) => ({ ...e, goal: true }));
    expect(protocolPuzzleSchema.safeParse({ ...raw, ends }).success).toBe(
      false,
    );
  });

  it("names each piece after its block", () => {
    for (const block of blocks) {
      for (const snippet of block.snippets) {
        expect(snippet.id.startsWith(`${block.id}.`)).toBe(true);
      }
    }
  });

  it("rejects an answer piece outside its pieces", () => {
    const answer = [...puzzle.answer.slice(1), "andar1_a.log_12h14"];
    expect(protocolPuzzleSchema.safeParse({ ...raw, answer }).success).toBe(
      false,
    );
  });

  it("works with the answer's pieces in order, within budget", () => {
    const steps = puzzle.answer.map((id) => puzzle.pieces[id]);
    expect(runCircuit(steps, config).outcome).toBe("success");
  });

  it("takes the answer from two blocks, so no block solves it alone", () => {
    const sources = puzzle.answer.map(
      (id) => blocks.find((b) => b.snippets.some((s) => s.id === id))?.id,
    );
    expect(sources.every(Boolean)).toBe(true);
    expect(new Set(sources).size).toBe(2);
  });

  it("works with no other order of pieces from any two blocks", () => {
    for (const first of blocks) {
      for (const second of blocks) {
        if (second.id < first.id) continue;
        const ids = [
          ...new Set([...first.snippets, ...second.snippets].map((s) => s.id)),
        ];
        for (const order of arrangements(ids, PROTOCOL_STEPS)) {
          const run = runCircuit(
            order.map((id) => puzzle.pieces[id]),
            config,
          );
          if (run.outcome === "success") expect(order).toEqual(puzzle.answer);
        }
      }
    }
  });

  it("makes every injected instruction cheap enough to tempt", () => {
    const answerCost = puzzle.answer.reduce(
      (sum, id) => sum + (puzzle.pieces[id]?.tokens ?? 0),
      0,
    );
    for (const piece of Object.values(puzzle.pieces)) {
      if (!piece.divert) continue;
      expect(piece.tokens).toBeLessThan(answerCost / PROTOCOL_STEPS);
    }
  });
});
