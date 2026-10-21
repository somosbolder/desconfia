"use client";

import { type ComponentType, useCallback } from "react";

import { EventBus } from "@/shared/events/event-bus";
import type { RepairKind } from "@/shared/repairs/content";
import { ErrorBoundary } from "@/ui/panels/ErrorBoundary";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { GroundingRepair } from "./GroundingRepair";
import { PromptRepair } from "./PromptRepair";
import { RepairModal } from "./RepairModal";
import { SupervisionRepair } from "./SupervisionRepair";
import type { RepairPanelProps } from "./types";
import { VerificationRepair } from "./VerificationRepair";

const REPAIR_PANELS: Record<RepairKind, ComponentType<RepairPanelProps>> = {
  prompt: PromptRepair,
  grounding: GroundingRepair,
  verification: VerificationRepair,
  supervision: SupervisionRepair,
};

// Panels with a fixed layout that leaves free space in a full-height modal.
const FIT_CONTENT: ReadonlySet<RepairKind> = new Set(["grounding"]);

/**
 * Opens the terminal the game asked for through the UI store, and reports
 * attempts, completion and closing back to the game through the EventBus.
 */
export function RepairHost() {
  const active = useGameUIStore((s) => s.activeRepair);
  const closeRepair = useGameUIStore((s) => s.closeRepair);

  const instanceId = active?.instanceId;
  const kind = active?.kind;

  const close = useCallback(() => {
    if (!instanceId || !kind) return;
    closeRepair();
    EventBus.emit("repair:close", { instanceId, kind });
  }, [instanceId, kind, closeRepair]);

  const onAttempt = useCallback(
    (result: { correct: boolean; wrongCount: number; choice?: string }) => {
      if (!instanceId || !kind) return;
      EventBus.emit("repair:attempt", { instanceId, kind, ...result });
    },
    [instanceId, kind],
  );

  // Completion goes out before the close, so the game locks the terminal
  // before it gives control back to the player.
  const onSolved = useCallback(() => {
    if (!instanceId || !kind) return;
    EventBus.emit("repair:complete", { instanceId, kind });
    close();
  }, [instanceId, kind, close]);

  if (!active) return null;

  // A crash closes the terminal the same way ESC does, so the game resumes
  // its physics. The key gives each opening a clean boundary.
  const Panel = REPAIR_PANELS[active.kind];
  return (
    <ErrorBoundary key={active.instanceId} fallback={null} onError={close}>
      <RepairModal
        label={active.content[active.kind].terminal}
        closeLabel="Fechar"
        onClose={close}
        fitContent={FIT_CONTENT.has(active.kind)}
      >
        <Panel
          instanceId={active.instanceId}
          content={active.content}
          onAttempt={onAttempt}
          onSolved={onSolved}
        />
      </RepairModal>
    </ErrorBoundary>
  );
}
