"use client";

import { Box } from "@mui/material";
import { useCallback } from "react";

import { EventBus } from "@/shared/events/event-bus";
import { RepairButton, RepairHeader } from "@/ui/repairs/primitives";
import { useRepairKeys } from "@/ui/repairs/RepairKeys";
import { RepairModal } from "@/ui/repairs/RepairModal";
import { useGameUIStore } from "@/ui/state/game-ui-store";

/**
 * Mock of the AI terminal the office computer opens. Confirming hands the
 * target level back to the game, which fades out and loads it. The real
 * conversation with the AI replaces the body of this panel later.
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

  return (
    <RepairModal
      label="Computador"
      closeLabel="Fechar"
      onClose={close}
      fitContent
    >
      <AiTerminalMock onConfirm={confirm} />
    </RepairModal>
  );
}

function AiTerminalMock({ onConfirm }: { onConfirm: () => void }) {
  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    e.preventDefault();
    onConfirm();
    return true;
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <RepairHeader
        terminal="Computador"
        title="Conversa com a IA"
        instructions="Interface provisória. A conversa com a IA entra aqui."
      />
      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <RepairButton onClick={onConfirm}>
          Entrar no Arquivo Interno
        </RepairButton>
      </Box>
    </Box>
  );
}
