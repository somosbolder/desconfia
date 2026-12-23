"use client";

import { Box } from "@mui/material";
import { type ReactNode, useRef, useState } from "react";

import { EventBus } from "@/shared/events/event-bus";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { RepairButton } from "@/ui/repairs/primitives";
import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { UI_LAYERS } from "@/ui/theme/tokens";

import { AudioSettings } from "./AudioSettings";
import { ControlsList } from "./ControlsList";
import { useFocusOnMount, useMenuKeys } from "./menuKeys";

const TITLE = "JOGO PAUSADO";
const RESUME_HINT = "Aperte ESC para voltar ao jogo.";
const CLOCK_HINT = "O relógio fica parado enquanto o menu está aberto.";
const RESUME = "CONTINUAR";
const LEAVE = "VOLTAR AO ESCRITÓRIO";
const CONFIRM_TITLE = "Voltar ao escritório?";
const CONFIRM_MESSAGE =
  "Todo o progresso desta fase será perdido. Na próxima vez, ela começa do início.";
const CANCEL = "CANCELAR";
const CREDITS_LABEL = "CRÉDITOS";

/**
 * The pause menu, in the middle of the game. While it is open the game
 * sleeps. ESC continues, or backs out of the confirmation. TAB moves
 * between the menu's controls and never leaves it.
 */
export function PauseMenuHost() {
  const open = useGameUIStore((s) => s.pauseOpen);
  const creditsOpen = useGameUIStore((s) => s.creditsOpen);
  // The credits cover the menu. Closing them brings the menu back.
  if (!open || creditsOpen) return null;
  return <PauseMenu />;
}

function PauseMenu() {
  const viewport = useCanvasViewport();
  const isPhase = useGameUIStore((s) => s.isPhase);
  const setPauseOpen = useGameUIStore((s) => s.setPauseOpen);
  const openCredits = useGameUIStore((s) => s.openCredits);
  const [confirming, setConfirming] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const resume = () => setPauseOpen(false);
  const leave = () => {
    setPauseOpen(false);
    EventBus.emit("pause:leave-level", undefined);
  };

  useMenuKeys(panelRef, () => {
    if (confirming) setConfirming(false);
    else setPauseOpen(false);
  });

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "rgba(0, 0, 0, 0.6)",
          pointerEvents: "auto",
          zIndex: UI_LAYERS.PANEL,
        }}
      >
        <Box
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={confirming ? CONFIRM_TITLE : TITLE}
          sx={{
            width: "min(92%, 600px)",
            maxHeight: "92%",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 3,
            p: { xs: 2.5, md: 3.5 },
            bgcolor: rc("surface"),
            color: rc("foreground"),
            border: `1px solid ${rc("border")}`,
            borderRadius: REPAIR_RADIUS.lg,
            boxShadow: `${REPAIR_SHADOWS.panel}, 0 0 32px -12px ${rc("primary")}`,
            fontFamily: REPAIR_FONTS.sans,
            animation: REPAIR_ANIMATIONS.rise,
          }}
        >
          {confirming ? (
            <LeaveConfirm
              key="confirm"
              onCancel={() => setConfirming(false)}
              onLeave={leave}
            />
          ) : (
            <MenuView
              key="menu"
              isPhase={isPhase}
              onResume={resume}
              onCredits={openCredits}
              onLeave={() => setConfirming(true)}
            />
          )}
        </Box>
      </Box>
    </CanvasViewportLayer>
  );
}

function MenuView({
  isPhase,
  onResume,
  onCredits,
  onLeave,
}: {
  isPhase: boolean;
  onResume: () => void;
  onCredits: () => void;
  onLeave: () => void;
}) {
  const resumeRef = useFocusOnMount<HTMLButtonElement>();
  const timed = useGameUIStore((s) => s.missionClock !== null);

  return (
    <>
      <Box sx={{ textAlign: "center" }}>
        <Box
          component="h2"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1.5rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
          }}
        >
          {TITLE}
        </Box>
        <Box
          component="p"
          sx={{ m: 0, mt: 0.75, color: rc("mutedForeground") }}
        >
          {timed ? `${CLOCK_HINT} ${RESUME_HINT}` : RESUME_HINT}
        </Box>
      </Box>
      <RepairButton ref={resumeRef} onClick={onResume}>
        {RESUME}
      </RepairButton>
      <Section title="Controles">
        <ControlsList />
      </Section>
      <Section title="Som">
        <AudioSettings />
      </Section>
      <RepairButton onClick={onCredits}>{CREDITS_LABEL}</RepairButton>
      {/* Last, away from CONTINUAR, since it throws the phase away. */}
      {isPhase && (
        <RepairButton variant="danger" onClick={onLeave}>
          {LEAVE}
        </RepairButton>
      )}
    </>
  );
}

function LeaveConfirm({
  onCancel,
  onLeave,
}: {
  onCancel: () => void;
  onLeave: () => void;
}) {
  // The safe choice has the focus, so ENTER does not throw the phase away.
  const cancelRef = useFocusOnMount<HTMLButtonElement>();

  return (
    <>
      <Box sx={{ textAlign: "center" }}>
        <Box
          component="h2"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1.5rem",
            fontWeight: 700,
          }}
        >
          {CONFIRM_TITLE}
        </Box>
        <Box
          component="p"
          sx={{
            m: 0,
            mt: 1.5,
            p: 1.5,
            border: `1px solid ${rc("destructive", 0.5)}`,
            borderRadius: REPAIR_RADIUS.md,
            bgcolor: rc("destructive", 0.08),
            lineHeight: 1.5,
          }}
        >
          {CONFIRM_MESSAGE}
        </Box>
      </Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
          gap: 1.25,
        }}
      >
        <RepairButton ref={cancelRef} onClick={onCancel}>
          {CANCEL}
        </RepairButton>
        <RepairButton variant="danger" onClick={onLeave}>
          {LEAVE}
        </RepairButton>
      </Box>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{ borderTop: `1px solid ${rc("border")}`, pt: 2 }}
    >
      <Box
        component="h3"
        sx={{ ...labelXs, fontFamily: REPAIR_FONTS.sans, m: 0, mb: 1.5 }}
      >
        {title}
      </Box>
      {children}
    </Box>
  );
}
