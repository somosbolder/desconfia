"use client";

import { Box } from "@mui/material";
import { type ComponentType, useCallback, useState } from "react";

import { EventBus } from "@/shared/events/event-bus";
import type { RepairKind } from "@/shared/repairs/content";
import { ErrorBoundary } from "@/ui/panels/ErrorBoundary";
import { type ActiveRepair, useGameUIStore } from "@/ui/state/game-ui-store";
import { TerminalShell } from "@/ui/terminal/TerminalShell";
import {
  TERMINAL_BORDER,
  TERMINAL_RADIUS,
  tc,
} from "@/ui/terminal/terminalTokens";

import { AmbiguityRepair } from "./AmbiguityRepair";
import { ContextRepair } from "./ContextRepair";
import { GroundingRepair } from "./GroundingRepair";
import { PromptRepair } from "./PromptRepair";
import { ProtocolRepair } from "./ProtocolRepair";
import { SupervisionRepair } from "./SupervisionRepair";
import type { RepairPanelProps } from "./types";
import { VerificationRepair } from "./VerificationRepair";

const REPAIR_PANELS: Record<RepairKind, ComponentType<RepairPanelProps>> = {
  prompt: PromptRepair,
  grounding: GroundingRepair,
  verification: VerificationRepair,
  supervision: SupervisionRepair,
  context: ContextRepair,
  ambiguity: AmbiguityRepair,
  protocol: ProtocolRepair,
};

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

  const onFail = useCallback(() => {
    if (!instanceId || !kind) return;
    EventBus.emit("repair:fail", { instanceId, kind });
  }, [instanceId, kind]);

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
  return (
    <ErrorBoundary key={active.instanceId} fallback={null} onError={close}>
      <RepairTerminal
        repair={active}
        onAttempt={onAttempt}
        onFail={onFail}
        onSolved={onSolved}
        onClose={close}
      />
    </ErrorBoundary>
  );
}

/**
 * A repair in the Sof-IA terminal. "Nova conversa" drops the repair's
 * progress and starts its panel over. Errors already reported still count.
 */
function RepairTerminal({
  repair,
  onAttempt,
  onFail,
  onSolved,
  onClose,
}: {
  repair: ActiveRepair;
  onAttempt: RepairPanelProps["onAttempt"];
  onFail: () => void;
  onSolved: () => void;
  onClose: () => void;
}) {
  const { instanceId, kind, content, history, blocks } = repair;
  const [round, setRound] = useState(0);
  const text = content[kind];
  const Panel = REPAIR_PANELS[kind];
  // The game opens only the terminals whose text the level brings. If one
  // opens without it anyway, the error boundary closes the terminal.
  if (!text) {
    throw new Error(`The level has no content for the ${kind} terminal`);
  }

  const restart = () => {
    useGameUIStore.getState().clearRepairProgress(instanceId);
    setRound((n) => n + 1);
  };

  return (
    <TerminalShell
      frame={content.frame}
      label={text.terminal}
      subtitle={text.terminal}
      panels={{ history, sources: content.sources, help: text.help }}
      bar={{ text: text.hint }}
      onRestart={restart}
      onClose={onClose}
    >
      <Box
        sx={{
          display: "flex",
          flex: 1,
          minHeight: 0,
          flexDirection: "column",
          alignItems: "center",
          px: { xs: 2, md: 3 },
          py: 2,
        }}
      >
        <Box
          component="section"
          aria-label={text.title}
          sx={{
            display: "flex",
            width: "100%",
            maxWidth: 1120,
            maxHeight: "100%",
            minHeight: 0,
            flexDirection: "column",
            p: { xs: 2, md: 2.5 },
            borderRadius: TERMINAL_RADIUS.lg,
            border: `1px solid ${TERMINAL_BORDER}`,
            bgcolor: tc("card", 0.55),
            boxShadow: `0 24px 60px -30px ${tc("shadow", 0.85)}`,
          }}
        >
          <Panel
            key={round}
            instanceId={instanceId}
            content={content}
            blocks={blocks ?? []}
            onAttempt={onAttempt}
            onFail={onFail}
            onSolved={onSolved}
          />
        </Box>
      </Box>
    </TerminalShell>
  );
}
