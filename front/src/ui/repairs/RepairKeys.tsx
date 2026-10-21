"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";

/** Returns true when the minigame used the key, so the modal ignores it. */
export type RepairKeyHandler = (e: KeyboardEvent) => boolean;

type HandlerRef = { current: RepairKeyHandler | null };

const RepairKeysContext = createContext<HandlerRef | null>(null);

export function RepairKeysProvider({
  handlerRef,
  children,
}: {
  handlerRef: HandlerRef;
  children: ReactNode;
}) {
  return (
    <RepairKeysContext.Provider value={handlerRef}>
      {children}
    </RepairKeysContext.Provider>
  );
}

/**
 * Registers the minigame's keyboard handler with the open RepairModal. The
 * modal owns the only window listener, so the game never sees these keys.
 * The latest handler is always used, so it can read current state.
 */
export function useRepairKeys(handler: RepairKeyHandler) {
  const ref = useContext(RepairKeysContext);
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (!ref) return;
    const forward: RepairKeyHandler = (e) => latest.current(e);
    ref.current = forward;
    return () => {
      if (ref.current === forward) ref.current = null;
    };
  }, [ref]);
}

/**
 * Game key: blocks the default and drops DOM focus left by a click,
 * otherwise the browser :focus-visible ring draws outside the minigame cursor.
 */
export function takeKey(e: KeyboardEvent) {
  e.preventDefault();
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && focused !== document.body) {
    focused.blur();
  }
}
