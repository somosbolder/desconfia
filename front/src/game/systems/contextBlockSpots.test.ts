import type { ContextBlockData } from "../data/ContextBlockContent";
import {
  type ContextBlockSpot,
  parseContextBlockSpots,
  placeContextBlocks,
} from "./contextBlockSpots";

const SCALE = 6;

function block(id: string): ContextBlockData {
  return {
    id,
    title: `Bloco ${id}`,
    date: "17/11, 12h25",
    theme: "Operação da rede",
    weight: 1,
    snippets: [],
  };
}

function spot(name: string, blockId: string | null, x = 0): ContextBlockSpot {
  return { name, block: blockId, x, y: 0 };
}

function blockProp(value: unknown) {
  return [{ name: "block", value }];
}

describe("parseContextBlockSpots", () => {
  it("reads only objects of class ContextBlock", () => {
    const spots = parseContextBlockSpots(
      [
        {
          objects: [
            { name: "T_1", type: "Token", x: 1, y: 2 },
            {
              name: "CT_1",
              type: "ContextBlock",
              x: 10,
              y: 20,
              properties: blockProp("andar1_a"),
            },
          ],
        },
      ],
      SCALE,
    );
    expect(spots).toEqual([{ name: "CT_1", block: "andar1_a", x: 60, y: 120 }]);
  });

  it("stands a rectangle on the middle of its bottom edge", () => {
    const [spot] = parseContextBlockSpots(
      [
        {
          objects: [
            {
              name: "CT_1",
              type: "ContextBlock",
              x: 10,
              y: 20,
              width: 14,
              height: 12,
            },
          ],
        },
      ],
      SCALE,
    );
    expect(spot).toMatchObject({ x: 17 * SCALE, y: 32 * SCALE });
  });

  it("stands a tile object on the middle of its width, at its y", () => {
    const [spot] = parseContextBlockSpots(
      [
        {
          objects: [
            {
              name: "CT_1",
              type: "ContextBlock",
              gid: 5,
              x: 10,
              y: 20,
              width: 16,
              height: 16,
            },
          ],
        },
      ],
      SCALE,
    );
    expect(spot).toMatchObject({ x: 18 * SCALE, y: 20 * SCALE });
  });

  it("names an object without a name by its id", () => {
    const [spot] = parseContextBlockSpots(
      [{ objects: [{ id: 42, type: "ContextBlock", x: 0, y: 0 }] }],
      SCALE,
    );
    expect(spot?.name).toBe("42");
  });

  it("gives an object without a text block property no block", () => {
    const spots = parseContextBlockSpots(
      [
        {
          objects: [
            { name: "CT_1", type: "ContextBlock", x: 0, y: 0 },
            {
              name: "CT_2",
              type: "ContextBlock",
              x: 0,
              y: 0,
              properties: blockProp(""),
            },
            {
              name: "CT_3",
              type: "ContextBlock",
              x: 0,
              y: 0,
              properties: blockProp(3),
            },
          ],
        },
      ],
      SCALE,
    );
    expect(spots.map((s) => s.block)).toEqual([null, null, null]);
  });
});

describe("placeContextBlocks", () => {
  it("puts each block on the spot that names it, in content order", () => {
    const a = block("a");
    const b = block("b");
    const result = placeContextBlocks(
      [a, b],
      [spot("CT_2", "b", 20), spot("CT_1", "a", 10)],
    );
    expect(result).toEqual({
      placed: [
        { data: a, x: 10, y: 0 },
        { data: b, x: 20, y: 0 },
      ],
      unplaced: [],
      strays: [],
    });
  });

  it("lists a block no spot names as unplaced", () => {
    const result = placeContextBlocks(
      [block("a"), block("b")],
      [spot("CT_1", "a")],
    );
    expect(result.placed.map((p) => p.data.id)).toEqual(["a"]);
    expect(result.unplaced).toEqual(["b"]);
  });

  it("lists a spot without block, with an unknown id or a repeated one as a stray", () => {
    const result = placeContextBlocks(
      [block("a")],
      [
        spot("CT_1", "a", 10),
        spot("CT_2", null),
        spot("CT_3", "zz"),
        spot("CT_4", "a", 40),
      ],
    );
    expect(result.placed).toEqual([{ data: block("a"), x: 10, y: 0 }]);
    expect(result.strays).toEqual(["CT_2", "CT_3", "CT_4"]);
  });
});
