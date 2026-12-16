"use client";

import CloseIcon from "@mui/icons-material/Close";
import { Box, IconButton, useMediaQuery } from "@mui/material";
import { useCallback, useEffect, useRef, useState } from "react";

import { EventBus } from "@/shared/events/event-bus";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { RepairButton, RichText } from "@/ui/repairs/primitives";
import {
  type RepairKeyHandler,
  RepairKeysProvider,
  takeKey,
  useCapturedKeys,
  useJustOpened,
  useRepairKeys,
} from "@/ui/repairs/RepairKeys";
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

const TITLE = "Como usar a mochila";
/** Same as the backpack's, so the tutorial reads as part of it. */
const BACKDROP = "rgba(0, 0, 0, 0.4)";
const BACKDROP_BLUR_PX = 3;
const CARD_MAX_WIDTH_PX = 640;
/** Room the card leaves at the canvas edges, in px. */
const EDGE_ROOM_PX = 32;

interface Step {
  title: string;
  /** Path under `public/assets/`, without the extension. */
  video: string;
  /** What the video shows, for a screen reader. */
  videoLabel: string;
  text: string;
}

const STEPS: Step[] = [
  {
    title: "Pegar blocos de contexto",
    video: "videos/tutorial/mochila-pegar",
    videoLabel: "A Marli anda até os blocos e pega um com a tecla E.",
    text: "Os blocos de contexto ficam nos andares. Perto de um bloco, aperte [E] para guardá-lo na mochila.",
  },
  {
    title: "Soltar blocos",
    video: "videos/tutorial/mochila-soltar",
    videoLabel:
      "A mochila abre com TAB, e o mouse arrasta um bloco até a lixeira.",
    text: "Aperte [TAB] ou clique na mochila do HUD para abri-la. *Arraste um bloco* até a lixeira ou para fora dos espaços, e ele cai aos pés da Marli. Pelo teclado, escolha com [W] [A] [D] e aperte [ENTER]. O terminal lê no máximo dois blocos.",
  },
  {
    title: "Peso da mochila",
    video: "videos/tutorial/mochila-peso",
    videoLabel:
      "A Marli pula alto com um bloco. Com três blocos, ela pula baixo e o HUD mostra salto reduzido.",
    text: "Cada bloco pesa, e o HUD mostra o peso que a Marli carrega. Acima da capacidade, os quadrados ficam vermelhos e aparece salto reduzido. Com peso demais, a Marli anda mais devagar e pula mais baixo. Solte os blocos que não ajudam.",
  },
];

/**
 * The tutorial the game opens on entering a level with context blocks:
 * three steps, picking a block up, dropping it and its weight, each with a
 * looping video.
 * Closing it goes back to the game through the EventBus.
 */
export function BackpackTutorialHost() {
  const open = useGameUIStore((s) => s.backpackTutorialOpen);
  const closeTutorial = useGameUIStore((s) => s.closeBackpackTutorial);

  const close = useCallback(() => {
    closeTutorial();
    EventBus.emit("backpack-tutorial:close", undefined);
  }, [closeTutorial]);

  if (!open) return null;
  return <BackpackTutorial onClose={close} />;
}

function BackpackTutorial({ onClose }: { onClose: () => void }) {
  const viewport = useCanvasViewport();
  const handlerRef = useRef<RepairKeyHandler | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useCapturedKeys(handlerRef, onClose);

  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-label={TITLE}
        tabIndex={-1}
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: BACKDROP,
          backdropFilter: `blur(${BACKDROP_BLUR_PX}px)`,
          pointerEvents: "auto",
          zIndex: UI_LAYERS.PANEL,
          fontFamily: REPAIR_FONTS.sans,
          color: rc("foreground"),
          outline: "none",
        }}
      >
        <RepairKeysProvider handlerRef={handlerRef}>
          <TutorialCard
            maxHeight={viewport.height - EDGE_ROOM_PX}
            onClose={onClose}
          />
        </RepairKeysProvider>
      </Box>
    </CanvasViewportLayer>
  );
}

function TutorialCard({
  maxHeight,
  onClose,
}: {
  maxHeight: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  // ENTER closes Sof-IA's last line right before this opens.
  const justOpened = useJustOpened();
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  const next = () => (last ? onClose() : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "enter" || key === " " || key === "arrowright" || key === "d") {
      takeKey(e);
      if (!e.repeat && !justOpened.current) next();
      return true;
    }
    if (key === "arrowleft" || key === "a") {
      takeKey(e);
      back();
      return true;
    }
    // TAB would open the backpack behind the tutorial.
    if (key === "tab") {
      takeKey(e);
      return true;
    }
    return false;
  });

  return (
    <Box
      component="section"
      aria-labelledby="backpack-tutorial-title"
      sx={{
        position: "relative",
        width: `min(${CARD_MAX_WIDTH_PX}px, calc(100% - ${EDGE_ROOM_PX}px))`,
        maxHeight,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 2,
        p: 3,
        borderRadius: REPAIR_RADIUS.lg,
        border: `1px solid ${rc("border")}`,
        bgcolor: rc("card"),
        boxShadow: REPAIR_SHADOWS.panel,
        animation: REPAIR_ANIMATIONS.rise,
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    >
      <IconButton
        aria-label="Fechar tutorial"
        onClick={onClose}
        sx={{
          position: "absolute",
          top: 8,
          right: 8,
          color: rc("mutedForeground"),
          "&:hover": { color: rc("foreground") },
        }}
      >
        <CloseIcon />
      </IconButton>
      <Box component="header" sx={{ flexShrink: 0 }}>
        <Box component="p" sx={{ ...labelXs, m: 0, color: rc("primary") }}>
          Mochila · {index + 1} de {STEPS.length}
        </Box>
        <Box
          component="h2"
          id="backpack-tutorial-title"
          sx={{
            mt: 0.5,
            mb: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1.25rem",
            fontWeight: 600,
          }}
        >
          {step.title}
        </Box>
      </Box>
      <TutorialVideo key={step.video} step={step} />
      <Box
        component="p"
        sx={{
          flexShrink: 0,
          m: 0,
          fontSize: "1rem",
          lineHeight: 1.6,
          color: rc("foreground"),
        }}
      >
        <RichText text={step.text} />
      </Box>
      <Box
        component="footer"
        sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 1.5 }}
      >
        <StepDots index={index} />
        <Box sx={{ flex: 1 }} />
        {index > 0 && (
          <RepairButton variant="ghost" onClick={back}>
            Voltar
          </RepairButton>
        )}
        <RepairButton onClick={next}>
          {last ? "Entendi" : "Próximo"}
        </RepairButton>
      </Box>
    </Box>
  );
}

/**
 * The step's video, muted and looping like a GIF. With reduced motion it
 * waits on its first frame, with controls to play it.
 */
function TutorialVideo({ step }: { step: Step }) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)", {
    noSsr: true,
  });
  return (
    <Box
      component="video"
      aria-label={step.videoLabel}
      autoPlay={!reducedMotion}
      controls={reducedMotion}
      muted
      loop
      playsInline
      preload="auto"
      sx={{
        display: "block",
        width: "100%",
        aspectRatio: "16 / 9",
        // On a short canvas the video shrinks, so the text and the buttons
        // stay in view.
        minHeight: 0,
        flexShrink: 1,
        objectFit: "contain",
        borderRadius: REPAIR_RADIUS.md,
        border: `1px solid ${rc("border")}`,
        bgcolor: rc("background"),
      }}
    >
      <source src={`/assets/${step.video}.webm`} type="video/webm" />
      <source src={`/assets/${step.video}.mp4`} type="video/mp4" />
    </Box>
  );
}

function StepDots({ index }: { index: number }) {
  return (
    <Box aria-hidden sx={{ display: "flex", gap: 0.75 }}>
      {STEPS.map((step, i) => (
        <Box
          key={step.video}
          sx={{
            width: i === index ? 20 : 8,
            height: 8,
            borderRadius: 4,
            bgcolor: i === index ? rc("primary") : rc("border"),
            transition: "width 150ms",
          }}
        />
      ))}
    </Box>
  );
}
