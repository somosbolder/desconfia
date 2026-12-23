"use client";

import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { useEffect, useRef, useState } from "react";

import type { BackpackBlock } from "@/shared/events/game-events";
import { REPAIR_BLOCK_SLOTS } from "@/shared/repairs/blockPuzzle";

import { takeKey, useRepairKeys } from "../RepairKeys";
import type { RepairPanelProps } from "../types";
import { useRepairProgress } from "../useRepairProgress";
import {
  type BoardTargets,
  type Cell,
  cellAfterRemoval,
  type Direction,
  firstCell,
  moveCursor,
  type Placement,
  piecesIn,
  place,
  prune,
  targetOf,
  unplace,
} from "./board";

/** A snippet of an inserted block, as a piece of the puzzle. */
export interface BoardPiece {
  id: string;
  blockId: string;
  label?: string;
  text: string;
  /** False when this terminal has no entry for it, as in another floor's block. */
  usable: boolean;
}

export interface BoardSlot {
  block: BackpackBlock;
  pieces: BoardPiece[];
}

/** What a check found. `wrong` lists the placed pieces that do not belong. */
export interface CheckResult {
  correct: boolean;
  wrongCount: number;
  wrong: readonly string[];
}

/**
 * `running` while the area animates a check, `failed` while the verdict of
 * a wrong check shows, `solved` from the right check on.
 */
export type BoardPhase = "idle" | "running" | "failed" | "solved";

/** What survives closing and reopening the terminal. */
interface BoardProgress {
  placement: Placement;
  solved: boolean;
}

export interface BoardOptions {
  instanceId: string;
  blocks: readonly BackpackBlock[];
  /** Whether this terminal has an entry for the piece. */
  knows: (pieceId: string) => boolean;
  targets: BoardTargets;
  /** The area row of the keyboard: tray pieces, shapes or sockets. */
  areaCells: (placement: Placement) => Cell[];
  /** Whether the placement is complete enough to check. */
  canConfirm: (placement: Placement) => boolean;
  check: (placement: Placement) => CheckResult;
  /** How long the area animates a check, in ms. */
  runMs: (placement: Placement) => number;
  onAttempt: RepairPanelProps["onAttempt"];
  /**
   * Whether a solved board waits for CONCLUIR, the player's approval. Off,
   * the terminal closes as soon as the right check ends its animation.
   */
  authorize?: boolean;
  /** The wrong check's feedback shows, once its animation ends. */
  onFail?: () => void;
  onSolved: () => void;
}

export interface Board {
  slots: (BoardSlot | null)[];
  pieces: ReadonlyMap<string, BoardPiece>;
  placement: Placement;
  phase: BoardPhase;
  /** The check whose verdict shows, until the placement changes. */
  lastCheck: CheckResult | null;
  /** Counts failed checks, so the shake plays again on each one. */
  failTick: number;
  cursor: Cell | null;
  /** A piece picked by keyboard or click, waiting for its target. */
  held: string | null;
  /** The piece being dragged. */
  dragging: string | null;
  confirmable: boolean;
  isPlaced: (pieceId: string) => boolean;
  /** A click on a cell: the keyboard cursor follows the mouse. */
  click: (cell: Cell) => void;
  dnd: {
    onDragStart: (e: DragStartEvent) => void;
    onDragEnd: (e: DragEndEvent) => void;
    onDragCancel: () => void;
  };
}

const KEY_DIRS: Record<string, Direction> = {
  w: "up",
  ArrowUp: "up",
  s: "down",
  ArrowDown: "down",
  a: "left",
  ArrowLeft: "left",
  d: "right",
  ArrowRight: "right",
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

function slotsOf(
  blocks: readonly BackpackBlock[],
  knows: (pieceId: string) => boolean,
): (BoardSlot | null)[] {
  return Array.from({ length: REPAIR_BLOCK_SLOTS }, (_, i) => {
    const block = blocks[i];
    if (!block) return null;
    return {
      block,
      pieces: block.snippets.map((snippet) => ({
        id: snippet.id,
        blockId: block.id,
        label: snippet.label,
        text: snippet.text,
        usable: knows(snippet.id),
      })),
    };
  });
}

/** The piece a drag carries, from the data of the draggable. */
function draggedPiece(e: DragStartEvent | DragEndEvent): string | null {
  const data = e.active.data.current as { pieceId?: unknown } | undefined;
  return typeof data?.pieceId === "string" ? data.pieceId : null;
}

/** The board's phase. The first that holds wins, from top to bottom. */
function phaseOf(
  running: boolean,
  solved: boolean,
  lastCheck: CheckResult | null,
): BoardPhase {
  if (running) return "running";
  if (solved) return "solved";
  if (lastCheck && !lastCheck.correct) return "failed";
  return "idle";
}

/**
 * State and input of a block terminal: the inserted blocks as slots, the
 * placement of their pieces, the keyboard cursor, drag and drop, and the
 * check. Each floor brings its targets and its check.
 */
export function useBlockBoard(options: BoardOptions): Board {
  const { instanceId, blocks, knows, targets, onAttempt, onSolved } = options;

  const slots = slotsOf(blocks, knows);
  const pieceList = slots.flatMap((slot) => slot?.pieces ?? []);
  const pieces = new Map(pieceList.map((p) => [p.id, p]));
  const usable = new Set(pieceList.filter((p) => p.usable).map((p) => p.id));

  const [progress, setProgress] = useRepairProgress<BoardProgress>(
    instanceId,
    () => ({ placement: [], solved: false }),
  );
  const placement = prune(progress.placement, usable, new Set(targets.ids));
  const solved = progress.solved;
  const isPlaced = (pieceId: string) =>
    targetOf(placement, pieceId) !== undefined;

  const [running, setRunning] = useState(false);
  const [lastCheck, setLastCheck] = useState<CheckResult | null>(null);
  const [failTick, setFailTick] = useState(0);
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const phase = phaseOf(running, solved, lastCheck);
  const locked = phase === "running" || phase === "solved";
  // After a wrong check, the player changes something before trying again.
  const confirmable = phase === "idle" && options.canConfirm(placement);

  // A change of placement clears the verdict of the last check.
  function setPlacement(next: Placement) {
    setProgress((prev) => ({ ...prev, placement: next }));
    setLastCheck(null);
  }

  /**
   * Puts a piece in a target. `from` is the piece's cell in the slots, when
   * it leaves one: the cursor then moves to the cell beside it, so the
   * player keeps placing from the slots.
   */
  function put(piece: string, target: string, from?: Cell) {
    setPlacement(place(placement, piece, target, targets.capacity));
    if (from) setCursor(cellAfterRemoval(pieceRows, from));
  }

  function pick(piece: string) {
    if (!usable.has(piece)) return;
    if (held === piece) {
      setHeld(null);
      return;
    }
    if (targets.route) {
      const target = targets.route(piece);
      if (target) put(piece, target, `piece:${piece}`);
      return;
    }
    setHeld(piece);
    const open =
      targets.ids.find(
        (t) => piecesIn(placement, t).length < targets.capacity,
      ) ?? targets.ids[0];
    if (open !== undefined) setCursor(`target:${open}`);
  }

  function confirm() {
    const result = options.check(placement);
    onAttempt({
      correct: result.correct,
      wrongCount: result.wrongCount,
      choices: placement.map(({ piece, target }) => `${target}:${piece}`),
    });
    setHeld(null);
    setLastCheck(result);
    if (result.correct) {
      setProgress((prev) => ({ ...prev, solved: true }));
      setCursor("confirm");
    }
    const ms = prefersReducedMotion() ? 0 : options.runMs(placement);
    const settle = () => {
      if (!result.correct) {
        setFailTick((n) => n + 1);
        options.onFail?.();
      } else if (!options.authorize) options.onSolved();
    };
    if (ms <= 0) {
      settle();
      return;
    }
    setRunning(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setRunning(false);
      settle();
    }, ms);
  }

  function activate(cell: Cell) {
    if (cell === "confirm") {
      if (phase === "solved") onSolved();
      else if (confirmable) confirm();
      return;
    }
    if (locked) return;
    if (cell.startsWith("piece:")) {
      pick(cell.slice("piece:".length));
    } else if (cell.startsWith("placed:")) {
      const piece = cell.slice("placed:".length);
      setPlacement(unplace(placement, piece));
      setCursor(`piece:${piece}`);
    } else if (cell.startsWith("target:")) {
      const target = cell.slice("target:".length);
      if (held) {
        put(held, target);
        setHeld(null);
        return;
      }
      const inside = piecesIn(placement, target);
      if (inside.length > 0) setPlacement(inside.reduce(unplace, placement));
    }
  }

  // Keyboard grid: a row per snippet line of the slots, then the area, then
  // the button. A piece in the area has left its slot, so it is not a cell
  // here. A held piece walks the targets only.
  const lines = Math.max(0, ...slots.map((slot) => slot?.pieces.length ?? 0));
  const pieceRows: Cell[][] = Array.from({ length: lines }, (_, i) =>
    slots.flatMap((slot) => {
      const piece = slot?.pieces[i];
      return piece?.usable && !isPlaced(piece.id)
        ? [`piece:${piece.id}` as Cell]
        : [];
    }),
  );
  const areaRow = options.areaCells(placement);
  const rows: Cell[][] = held
    ? [areaRow.filter((cell) => cell.startsWith("target:"))]
    : phase === "solved"
      ? [["confirm"]]
      : [...pieceRows, areaRow, confirmable ? ["confirm"] : []];
  const current =
    cursor && rows.flat().includes(cursor) ? cursor : firstCell(rows);

  useRepairKeys((e) => {
    if (dragging) return false;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const dir = KEY_DIRS[key];
    const confirmKey = key === "Enter" || key === " ";
    if (phase === "running") {
      // The animation finishes first. ESC still closes the terminal.
      if (dir || confirmKey) {
        takeKey(e);
        return true;
      }
      return false;
    }
    if (dir) {
      takeKey(e);
      setCursor(moveCursor(rows, current, dir));
      return true;
    }
    if (confirmKey) {
      takeKey(e);
      if (!e.repeat && current) activate(current);
      return true;
    }
    if ((key === "Escape" || key === "Backspace") && held) {
      takeKey(e);
      setCursor(`piece:${held}`);
      setHeld(null);
      return true;
    }
    return false;
  });

  return {
    slots,
    pieces,
    placement,
    phase,
    lastCheck,
    failTick,
    cursor: current,
    held,
    dragging,
    confirmable,
    isPlaced,
    click: (cell) => {
      if (cell !== "confirm") setCursor(cell);
      activate(cell);
    },
    dnd: {
      onDragStart: (e) => {
        const piece = draggedPiece(e);
        if (!piece) return;
        setDragging(piece);
        setHeld(null);
        setCursor(`piece:${piece}`);
      },
      onDragEnd: (e) => {
        setDragging(null);
        const piece = draggedPiece(e);
        if (!piece || !e.over || locked) return;
        const over = String(e.over.id);
        // A piece dragged out of its slot; one dragged from the area has none.
        const from: Cell | undefined = isPlaced(piece)
          ? undefined
          : `piece:${piece}`;
        if (over === "slots") {
          if (isPlaced(piece)) setPlacement(unplace(placement, piece));
        } else if (over === "area") {
          const target = targets.route?.(piece);
          if (target) put(piece, target, from);
        } else if (over.startsWith("target:")) {
          put(piece, over.slice("target:".length), from);
        }
      },
      onDragCancel: () => setDragging(null),
    },
  };
}
