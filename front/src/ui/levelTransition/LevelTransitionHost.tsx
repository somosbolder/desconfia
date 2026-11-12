"use client";

import { Box } from "@mui/material";
import { useCallback } from "react";

import { EventBus } from "@/shared/events/event-bus";
import { RepairButton } from "@/ui/repairs/primitives";
import { useRepairKeys } from "@/ui/repairs/RepairKeys";
import { RepairModal } from "@/ui/repairs/RepairModal";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { AiTerminal } from "./AiTerminal";

/**
 * The Sof-IA terminal the office computer opens. The conversation with the
 * AI ends on a button that hands the target level back to the game, which
 * fades out and loads it. Without a conversation, a small panel shows only
 * that button.
 */
export function LevelTransitionHost() {
  const transition = useGameUIStore((s) => s.levelTransition);
  const closeLevelTransition = useGameUIStore((s) => s.closeLevelTransition);

  const targetLevelId = transition?.targetLevelId;

  const close = useCallback(() => {
    if (!targetLevelId) return;
    closeLevelTransition();
    EventBus.emit("level-transition:close", { targetLevelId });
  }, [targetLevelId, closeLevelTransition]);

  const confirm = useCallback(() => {
    if (!targetLevelId) return;
    closeLevelTransition();
    EventBus.emit("level-transition:confirm", { targetLevelId });
  }, [targetLevelId, closeLevelTransition]);

  if (!transition) return null;

  if (transition.chat) {
    return (
      <AiTerminal
        content={transition.chat}
        onConfirm={confirm}
        onClose={close}
      />
    );
  }

  return (
    <RepairModal
      label="Computador"
      closeLabel="Fechar"
      onClose={close}
      fitContent
    >
      <ConfirmOnly onConfirm={confirm} />
    </RepairModal>
  );
}

function ConfirmOnly({ onConfirm }: { onConfirm: () => void }) {
  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    e.preventDefault();
    onConfirm();
    return true;
  });

  return (
    <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
      <RepairButton onClick={onConfirm}>Entrar no Arquivo Interno</RepairButton>
    </Box>
  );
}
