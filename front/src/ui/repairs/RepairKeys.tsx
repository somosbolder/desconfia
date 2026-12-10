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

// Keys that would scroll the page if their default ran.
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  " ",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);

/**
 * While the panel is up, every keydown stops at the window, so nothing
 * reaches Phaser or the overlay shortcuts. The handler in `handlerRef` runs
 * first. A key it leaves unused gets the panel defaults: ESC calls
 * `onClose`, and keys that would scroll the page do nothing.
 */
export function useCapturedKeys(handlerRef: HandlerRef, onClose?: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      e.stopPropagation();
      const consumed = handlerRef.current?.(e) ?? false;
      if (consumed) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [handlerRef]);
}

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
 * Registers the minigame's keyboard handler with the open terminal or
 * RepairModal. It owns the only window listener, so the game never sees
 * these keys. The latest handler is always used, so it can read current
 * state.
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
 * How long a panel that can open right as a dialogue ends ignores ENTER,
 * in ms. ENTER advances dialogues, so a quick extra press on the last line
 * would confirm the panel before anyone reads it.
 */
export const JUST_OPENED_MS = 400;

/** True for `JUST_OPENED_MS` after the panel mounts. */
export function useJustOpened() {
  const justOpened = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      justOpened.current = false;
    }, JUST_OPENED_MS);
    return () => clearTimeout(timer);
  }, []);

  return justOpened;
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
