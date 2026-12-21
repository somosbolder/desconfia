import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseContextBlocks } from "@/game/data/ContextBlockContent";
import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";

import {
  ambiguityPuzzleSchema,
  fitFragment,
  fitShapes,
  SHAPES,
  type ShapeKind,
  shapesInSessionOrder,
} from "./ambiguity";

function readAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

const level = LEVEL_REGISTRY.level_02?.data;
const raw = readAsset(level?.repairs?.ambiguity ?? "") as Record<
  string,
  unknown
>;
const puzzle = ambiguityPuzzleSchema.parse(raw);
const parsedBlocks = parseContextBlocks(readAsset(level?.contextBlocks ?? ""));
if (!parsedBlocks.ok) throw new Error(parsedBlocks.errors.join("\n"));
const blocks = parsedBlocks.content.blocks.filter((b) =>
  puzzle.blocks.includes(b.id),
);

const gapOf = (shape: ShapeKind) =>
  puzzle.shapes.find((s) => s.shape === shape)?.cut ?? 0;
const square = (cut: number) => ({ shape: "square", cut }) as const;

describe("fitFragment", () => {
  it("closes the gap with a fragment of the same cut", () => {
    expect(fitFragment(square(0.4), square(0.4))).toBe("exact");
  });

  it("leaves the gap open with a smaller fragment", () => {
    expect(fitFragment(square(0.4), square(0.32))).toBe("small");
  });

  it("runs over the shape with a larger fragment", () => {
    expect(fitFragment(square(0.25), square(0.3))).toBe("large");
  });

  it("refuses a fragment of another shape, even of the same cut", () => {
    expect(fitFragment(square(0.4), { shape: "circle", cut: 0.4 })).toBe(
      "other",
    );
  });

  it("says when no fragment is there", () => {
    expect(fitFragment(square(0.4), undefined)).toBe("empty");
  });
});

describe("fitShapes", () => {
  it("makes the instruction clear only when every shape closes", () => {
    const exact = fitShapes(puzzle.shapes, (shape) => ({
      shape,
      cut: gapOf(shape),
    }));
    expect(exact.clear).toBe(true);

    const oneOff = fitShapes(puzzle.shapes, (shape) => ({
      shape,
      cut: shape === "circle" ? gapOf(shape) / 2 : gapOf(shape),
    }));
    expect(oneOff.clear).toBe(false);
    expect(oneOff.fits.circle).toBe("small");
    expect(oneOff.fits.square).toBe("exact");
  });
});

describe("the incomplete shapes of level_02", () => {
  it("rejects a shape listed twice", () => {
    const shapes = puzzle.shapes.map((s) => ({ ...s, shape: "square" }));
    expect(ambiguityPuzzleSchema.safeParse({ ...raw, shapes }).success).toBe(
      false,
    );
  });

  it("rejects an expression missing from the request", () => {
    const shapes = puzzle.shapes.map((s, i) =>
      i === 0 ? { ...s, expression: "palavras ausentes" } : s,
    );
    expect(ambiguityPuzzleSchema.safeParse({ ...raw, shapes }).success).toBe(
      false,
    );
  });

  it("gives every block one piece per shape, named after the block", () => {
    for (const block of blocks) {
      const shapes = block.snippets.map((s) => puzzle.pieces[s.id]?.shape);
      expect([...shapes].sort()).toEqual([...SHAPES].sort());
      for (const snippet of block.snippets) {
        expect(snippet.id.startsWith(`${block.id}.`)).toBe(true);
      }
    }
  });

  it("closes the shapes only with the answer's fragments", () => {
    for (const block of blocks) {
      for (const snippet of block.snippets) {
        const piece = puzzle.pieces[snippet.id];
        if (!piece) throw new Error(`no entry for ${snippet.id}`);
        const fit = fitFragment(
          { shape: piece.shape, cut: gapOf(piece.shape) },
          piece,
        );
        if (block.id === puzzle.answer) expect(fit).toBe("exact");
        else expect(fit).not.toBe("exact");
      }
    }
  });

  it("keeps every wrong fragment at least 15% off its gap, so the miss shows", () => {
    for (const [id, piece] of Object.entries(puzzle.pieces)) {
      if (id.startsWith(`${puzzle.answer}.`)) continue;
      const gap = gapOf(piece.shape);
      expect(Math.abs(piece.cut - gap) / gap).toBeGreaterThanOrEqual(0.15);
    }
  });
});

describe("shapesInSessionOrder", () => {
  const kinds = (sessionId: string) =>
    shapesInSessionOrder(puzzle.shapes, sessionId).map((s) => s.shape);
  const sessionWith = (seed: number) =>
    `${seed.toString(16).padStart(8, "0")}-0000-4000-8000-000000000000`;

  it("keeps the order of the content for a session without hex digits", () => {
    expect(kinds("")).toEqual(puzzle.shapes.map((s) => s.shape));
  });

  it("gives the same order to every call of one session", () => {
    expect(kinds(sessionWith(4))).toEqual(kinds(sessionWith(4)));
  });

  it("draws one of six orders, and each shape stays once", () => {
    const orders = new Set<string>();
    for (let seed = 0; seed < 6; seed++) {
      const order = kinds(sessionWith(seed));
      expect([...order].sort()).toEqual([...SHAPES].sort());
      orders.add(order.join(","));
    }
    expect(orders.size).toBe(6);
  });

  it("returns a new list and leaves the content as it was", () => {
    const before = puzzle.shapes.map((s) => s.shape);
    const sorted = shapesInSessionOrder(puzzle.shapes, sessionWith(5));
    expect(sorted).not.toBe(puzzle.shapes);
    expect(puzzle.shapes.map((s) => s.shape)).toEqual(before);
  });
});
