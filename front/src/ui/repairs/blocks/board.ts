// Pure state of a block terminal: where each piece sits and how the keyboard
// cursor walks the panel. The React hook keeps this state; tests drive it
// without a DOM.

/** Where each placed piece sits, in the order the player placed them. */
export type Placement = readonly { piece: string; target: string }[];

export interface BoardTargets {
  /** The targets in reading order. They form the area row of the keyboard. */
  ids: readonly string[];
  /** Pieces one target holds. `Infinity` makes it a tray. */
  capacity: number;
  /**
   * Where a piece goes when the player does not choose, such as the tray.
   * Without it, the player picks the target.
   */
  route?: (pieceId: string) => string | null;
}

export function targetOf(
  placement: Placement,
  piece: string,
): string | undefined {
  return placement.find((p) => p.piece === piece)?.target;
}

export function piecesIn(placement: Placement, target: string): string[] {
  return placement.filter((p) => p.target === target).map((p) => p.piece);
}

/**
 * Puts a piece in a target, moving it if it sat elsewhere. A full target
 * gives back the piece that has been there longest.
 */
export function place(
  placement: Placement,
  piece: string,
  target: string,
  capacity: number,
): Placement {
  const rest = placement.filter((p) => p.piece !== piece);
  const inTarget = piecesIn(rest, target);
  const evicted = inTarget.length >= capacity ? inTarget[0] : undefined;
  return [...rest.filter((p) => p.piece !== evicted), { piece, target }];
}

export function unplace(placement: Placement, piece: string): Placement {
  return placement.filter((p) => p.piece !== piece);
}

/**
 * Keeps the placements whose piece and target still exist. The inserted
 * blocks can change between two openings of the terminal.
 */
export function prune(
  placement: Placement,
  pieces: ReadonlySet<string>,
  targets: ReadonlySet<string>,
): Placement {
  return placement.filter((p) => pieces.has(p.piece) && targets.has(p.target));
}

/**
 * A spot the keyboard cursor can stand on: a piece in a slot, a piece in
 * the area, a target of the area, or the button.
 */
export type Cell =
  | `piece:${string}`
  | `placed:${string}`
  | `target:${string}`
  | "confirm";

export type Direction = "up" | "down" | "left" | "right";

function locate(rows: readonly (readonly Cell[])[], cell: Cell | null) {
  if (cell === null) return null;
  for (let r = 0; r < rows.length; r++) {
    const c = rows[r]?.indexOf(cell) ?? -1;
    if (c >= 0) return { r, c };
  }
  return null;
}

/** The first cell of the grid, or null when it is empty. */
export function firstCell(rows: readonly (readonly Cell[])[]): Cell | null {
  return rows.find((row) => row.length > 0)?.[0] ?? null;
}

/**
 * The cell that takes the cursor when `cell` leaves the grid: the cell at the
 * same column of its row, else the same column of the nearest row with cells,
 * looking up first. Null when no other cell is left.
 */
export function cellAfterRemoval(
  rows: readonly (readonly Cell[])[],
  cell: Cell,
): Cell | null {
  const at = locate(rows, cell);
  if (!at) return firstCell(rows);
  const without = (r: number) => (rows[r] ?? []).filter((c) => c !== cell);
  const pick = (cells: readonly Cell[]) =>
    cells[Math.min(at.c, cells.length - 1)] ?? null;
  const same = without(at.r);
  if (same.length > 0) return pick(same);
  for (const step of [-1, 1]) {
    for (let r = at.r + step; r >= 0 && r < rows.length; r += step) {
      const next = without(r);
      if (next.length > 0) return pick(next);
    }
  }
  return null;
}

/**
 * Moves the cursor over a grid of rows. Up and down skip empty rows and keep
 * the column as close as the new row allows. Left and right stop at the
 * ends. A cursor outside the grid lands on its first cell.
 */
export function moveCursor(
  rows: readonly (readonly Cell[])[],
  from: Cell | null,
  dir: Direction,
): Cell | null {
  const at = locate(rows, from);
  if (!at) return firstCell(rows);
  const row = rows[at.r] ?? [];
  if (dir === "left") return row[Math.max(at.c - 1, 0)] ?? from;
  if (dir === "right") return row[Math.min(at.c + 1, row.length - 1)] ?? from;
  const step = dir === "down" ? 1 : -1;
  for (let r = at.r + step; r >= 0 && r < rows.length; r += step) {
    const next = rows[r] ?? [];
    if (next.length > 0) return next[Math.min(at.c, next.length - 1)] ?? from;
  }
  return from;
}
