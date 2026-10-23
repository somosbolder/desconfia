"use client";

import { useCallback } from "react";
import { EventBus } from "@/shared/events/event-bus";

/**
 * Hook for playing UI sounds from React components.
 * Emits events that are handled by the Phaser game scene.
 */
export function useSound() {
  const playBadgeUnlock = useCallback(() => {
    EventBus.emit("ui:sound-badge-unlock", undefined);
  }, []);

  const playLevelComplete = useCallback(() => {
    EventBus.emit("ui:sound-level-complete", undefined);
  }, []);

  return {
    playBadgeUnlock,
    playLevelComplete,
  };
}
