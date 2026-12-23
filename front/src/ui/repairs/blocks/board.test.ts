import {
  type Cell,
  cellAfterRemoval,
  firstCell,
  moveCursor,
  type Placement,
  piecesIn,
  place,
  prune,
  targetOf,
  unplace,
} from "./board";

describe("placement", () => {
  it("adds pieces to a tray in the order they arrive", () => {
    let placement: Placement = [];
    placement = place(placement, "a", "tray", Number.POSITIVE_INFINITY);
    placement = place(placement, "b", "tray", Number.POSITIVE_INFINITY);
    expect(piecesIn(placement, "tray")).toEqual(["a", "b"]);
  });

  it("moves a piece that sat in another target", () => {
    const placement = place([{ piece: "a", target: "s1" }], "a", "s2", 1);
    expect(placement).toEqual([{ piece: "a", target: "s2" }]);
  });

  it("gives back the piece of a full target", () => {
    const placement = place(
      [
        { piece: "a", target: "s1" },
        { piece: "b", target: "s2" },
      ],
      "c",
      "s1",
      1,
    );
    expect(targetOf(placement, "a")).toBeUndefined();
    expect(targetOf(placement, "c")).toBe("s1");
    expect(targetOf(placement, "b")).toBe("s2");
  });

  it("takes a piece out", () => {
    expect(unplace([{ piece: "a", target: "tray" }], "a")).toEqual([]);
  });

  it("drops placements of pieces or targets that are gone", () => {
    const placement = [
      { piece: "a", target: "s1" },
      { piece: "b", target: "s2" },
      { piece: "c", target: "gone" },
    ];
    expect(
      prune(placement, new Set(["a", "c"]), new Set(["s1", "s2"])),
    ).toEqual([{ piece: "a", target: "s1" }]);
  });
});

describe("keyboard grid", () => {
  const rows: Cell[][] = [
    ["piece:a1", "piece:b1"],
    ["piece:a2"],
    [],
    ["target:t1", "target:t2", "target:t3"],
    ["confirm"],
  ];

  it("starts on the first cell", () => {
    expect(firstCell(rows)).toBe("piece:a1");
    expect(moveCursor(rows, null, "down")).toBe("piece:a1");
    expect(firstCell([[], []])).toBeNull();
  });

  it("moves along a row and stops at its ends", () => {
    expect(moveCursor(rows, "piece:a1", "right")).toBe("piece:b1");
    expect(moveCursor(rows, "piece:b1", "right")).toBe("piece:b1");
    expect(moveCursor(rows, "piece:a1", "left")).toBe("piece:a1");
  });

  it("keeps the column as close as the next row allows", () => {
    expect(moveCursor(rows, "piece:b1", "down")).toBe("piece:a2");
    expect(moveCursor(rows, "target:t3", "up")).toBe("piece:a2");
  });

  it("skips empty rows", () => {
    expect(moveCursor(rows, "piece:a2", "down")).toBe("target:t1");
    expect(moveCursor(rows, "target:t2", "down")).toBe("confirm");
    expect(moveCursor(rows, "confirm", "down")).toBe("confirm");
  });

  it("lands on the first cell from a cell that left the grid", () => {
    expect(moveCursor(rows, "placed:x", "left")).toBe("piece:a1");
  });

  it("gives the cursor to the cell beside a piece that leaves its row", () => {
    expect(cellAfterRemoval(rows, "piece:a1")).toBe("piece:b1");
    expect(cellAfterRemoval(rows, "piece:b1")).toBe("piece:a1");
  });

  it("gives the cursor to the same column of the nearest row with cells", () => {
    // a2 is alone in its row: the row above keeps the column.
    expect(cellAfterRemoval(rows, "piece:a2")).toBe("piece:a1");
    const sparse: Cell[][] = [["piece:a"], [], ["piece:b", "piece:c"]];
    expect(cellAfterRemoval(sparse, "piece:a")).toBe("piece:b");
  });

  it("gives no cursor when the piece was the last cell", () => {
    expect(cellAfterRemoval([["piece:a"]], "piece:a")).toBeNull();
  });
});
