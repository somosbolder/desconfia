import {
  assignSlots,
  dropsAt,
  EMPTY_SLOTS,
  nextSlot,
  SLOT_CENTERS,
  STAGE,
  TRASH,
} from "./backpackSlots";

describe("assignSlots", () => {
  it("fills the spots in the order the blocks were collected", () => {
    expect(assignSlots(EMPTY_SLOTS, ["a", "b"])).toEqual(["a", "b", null]);
  });

  it("leaves a gap where a block was dropped", () => {
    expect(assignSlots(["a", "b", "c"], ["a", "c"])).toEqual(["a", null, "c"]);
  });

  it("puts a block collected again in the first free spot", () => {
    expect(assignSlots(["a", null, "c"], ["a", "c", "b"])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});

describe("nextSlot", () => {
  it("goes up to the top spot with W", () => {
    expect(nextSlot(1, "w")).toBe(0);
    expect(nextSlot(2, "ArrowUp")).toBe(0);
  });

  it("goes to the bottom spots with A and D", () => {
    expect(nextSlot(0, "a")).toBe(1);
    expect(nextSlot(0, "D")).toBe(2);
    expect(nextSlot(2, "ArrowLeft")).toBe(1);
    expect(nextSlot(1, "ArrowRight")).toBe(2);
  });

  it("goes down from the top spot to the left one with S", () => {
    expect(nextSlot(0, "s")).toBe(1);
    expect(nextSlot(2, "ArrowDown")).toBe(2);
  });

  it("ignores keys that do not move", () => {
    expect(nextSlot(0, "Enter")).toBeNull();
  });
});

describe("dropsAt", () => {
  it("keeps a block let go on a spot or between the spots", () => {
    for (const { x, y } of SLOT_CENTERS) expect(dropsAt(x, y)).toBe(false);
    expect(dropsAt(STAGE.width / 2, 200)).toBe(false);
  });

  it("drops a block let go on the bin", () => {
    expect(dropsAt(TRASH.x, TRASH.y)).toBe(true);
    expect(dropsAt(TRASH.x + TRASH.radius - 1, TRASH.y)).toBe(true);
  });

  it("drops a block let go off the triangle", () => {
    expect(dropsAt(20, 20)).toBe(true);
    expect(dropsAt(STAGE.width - 20, 20)).toBe(true);
    expect(dropsAt(-50, STAGE.height / 2)).toBe(true);
    expect(dropsAt(STAGE.width / 2, STAGE.height + 50)).toBe(true);
  });
});
