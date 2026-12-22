"use client";

import { useCallback } from "react";
import { EventBus } from "@/shared/events/event-bus";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { CreditsScreen } from "./CreditsScreen";

/**
 * Shows the credits over the game when `openCredits` runs: once Rodrigo's call
 * after the last level ends, and from the pause menu. Closing emits
 * `credits:close`, which the scene reads to know the credits are done.
 */
export function CreditsHost() {
  const open = useGameUIStore((s) => s.creditsOpen);
  const closeCredits = useGameUIStore((s) => s.closeCredits);
  const viewport = useCanvasViewport();

  const close = useCallback(() => {
    closeCredits();
    EventBus.emit("credits:close", undefined);
  }, [closeCredits]);

  if (!open) return null;

  return (
    <CanvasViewportLayer viewport={viewport}>
      <CreditsScreen onClose={close} />
    </CanvasViewportLayer>
  );
}
