"use client";

import { useCallback, useEffect, useRef } from "react";

import { useGameUIStore } from "@/ui/state/game-ui-store";

type Update<T> = T | ((prev: T) => T);

/**
 * State kept in the UI store per placeholder, so closing a terminal and
 * opening it again restores where the player left it. `init` runs once,
 * on the first opening of the session.
 */
export function useRepairProgress<T>(
  instanceId: string,
  init: () => T,
): [T, (update: Update<T>) => void] {
  const stored = useGameUIStore((s) => s.repairProgress[instanceId]) as
    | T
    | undefined;
  const initial = useRef<T | null>(null);
  if (stored === undefined && initial.current === null) {
    initial.current = init();
  }
  const value = stored ?? (initial.current as T);

  useEffect(() => {
    if (stored === undefined) {
      useGameUIStore.getState().setRepairProgress(instanceId, value);
    }
  }, [instanceId, stored, value]);

  const update = useCallback(
    (next: Update<T>) => {
      const { repairProgress, setRepairProgress } = useGameUIStore.getState();
      const prev = (repairProgress[instanceId] as T | undefined) ?? value;
      setRepairProgress(
        instanceId,
        typeof next === "function" ? (next as (p: T) => T)(prev) : next,
      );
    },
    [instanceId, value],
  );

  return [value, update];
}
