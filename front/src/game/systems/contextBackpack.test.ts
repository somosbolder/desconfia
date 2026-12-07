import type { ContextBlockData } from "../data/ContextBlockContent";
import { BACKPACK_LOAD } from "../objects/PlayerConfig";
import { ContextBackpack, dropSpot, loadEffect } from "./contextBackpack";

function block(id: string, weight = 1): ContextBlockData {
  return {
    id,
    x: 0,
    y: 0,
    title: `Bloco ${id}`,
    date: "17/11",
    theme: "Tema",
    weight,
    snippets: [],
  };
}

/** Jump height as a share of the full jump, from the take-off velocity. */
function jumpShare(weight: number): number {
  return (loadEffect(weight).jumpVelocityY / loadEffect(0).jumpVelocityY) ** 2;
}

describe("loadEffect", () => {
  it("keeps the full walk and jump with nothing carried", () => {
    expect(loadEffect(0).speed).toBe(1);
    expect(jumpShare(0)).toBe(1);
  });

  it("follows the load table for each weight", () => {
    BACKPACK_LOAD.BY_WEIGHT.forEach((entry, weight) => {
      expect(loadEffect(weight).speed).toBe(entry.speed);
      expect(jumpShare(weight)).toBeCloseTo(entry.jumpHeight);
    });
  });

  it("uses the last entry past the end of the table", () => {
    const last = BACKPACK_LOAD.BY_WEIGHT.length - 1;
    expect(loadEffect(last + 3)).toEqual(loadEffect(last));
  });

  it("jumps upwards, never faster than the body's top vertical speed", () => {
    expect(loadEffect(0).jumpVelocityY).toBe(-1300);
  });
});

describe("dropSpot", () => {
  const SPACING = 100;
  const takenAt =
    (...xs: number[]) =>
    (x: number) =>
      xs.some((t) => Math.abs(t - x) < SPACING);
  const anywhere = () => true;

  it("takes Marli's spot when it is free", () => {
    expect(dropSpot(500, 1, SPACING, takenAt(), anywhere)).toBe(500);
  });

  it("moves to the side Marli faces when her spot is taken", () => {
    expect(dropSpot(500, 1, SPACING, takenAt(500), anywhere)).toBe(600);
    expect(dropSpot(500, -1, SPACING, takenAt(500), anywhere)).toBe(400);
  });

  it("tries the other side when the facing one is taken", () => {
    expect(dropSpot(500, 1, SPACING, takenAt(500, 600), anywhere)).toBe(400);
  });

  it("does not pass a wall or a gap", () => {
    const beforeWall = (x: number) => x < 550;
    expect(dropSpot(500, 1, SPACING, takenAt(500), beforeWall)).toBe(400);
    // Beyond the wall the floor is free, but the block would be out of reach.
    const wallAt600 = (x: number) => x !== 600;
    expect(
      dropSpot(500, 1, SPACING, takenAt(500, 400, 300, 200), wallAt600),
    ).toBe(500);
  });

  it("takes Marli's spot when there is no room beside her", () => {
    const nowhere = (x: number) => x === 500;
    expect(dropSpot(500, 1, SPACING, takenAt(500), nowhere)).toBe(500);
  });
});

describe("ContextBackpack", () => {
  it("sums the weight of the blocks carried", () => {
    const backpack = new ContextBackpack();
    backpack.add(block("A"));
    backpack.add(block("B", 2));
    expect(backpack.weight).toBe(3);
  });

  it("keeps the order of collection", () => {
    const backpack = new ContextBackpack();
    backpack.add(block("B"));
    backpack.add(block("A"));
    expect(backpack.blocks.map((b) => b.id)).toEqual(["B", "A"]);
  });

  it("carries a block only once", () => {
    const backpack = new ContextBackpack();
    backpack.add(block("A"));
    backpack.add(block("A"));
    expect(backpack.weight).toBe(1);
  });

  it("returns the block it removes, and null for one it lacks", () => {
    const backpack = new ContextBackpack();
    const a = block("A");
    backpack.add(a);
    expect(backpack.remove("A")).toBe(a);
    expect(backpack.remove("A")).toBeNull();
    expect(backpack.weight).toBe(0);
  });

  it("empties on clear", () => {
    const backpack = new ContextBackpack();
    backpack.add(block("A"));
    backpack.add(block("B", 2));
    backpack.clear();
    expect(backpack.blocks).toEqual([]);
    expect(backpack.weight).toBe(0);
  });
});
