"use client";

import ArrowRight from "@mui/icons-material/ArrowRight";
import { Box, Typography } from "@mui/material";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAudioAccessibility } from "@/lib/audio";
import {
  MAX_DIALOGUE_LENGTH,
  type Mood,
  portraitPath,
  SPEAKER_NAMES,
  SPEAKER_SIDE,
  type SpeakerId,
  speakerInitials,
} from "@/shared/dialogue/speakerLine";
import { EventBus } from "@/shared/events/event-bus";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { useDialogueStore } from "@/ui/state/dialogue-store";
import {
  TERMINAL_FONTS,
  TERMINAL_INPUT_BORDER,
  TERMINAL_RADIUS,
  TERMINAL_SHADOWS,
  tc,
} from "@/ui/terminal/terminalTokens";
import { UI_LAYERS } from "@/ui/theme/tokens";

const TYPING_SPEED = 30;
const BUBBLE_MAX_WIDTH = 900;
const BUBBLE_HALF = BUBBLE_MAX_WIDTH / 2;
const VIEWPORT_MARGIN = 24;
const TRIANGLE_HEIGHT = 28;
const HEAD_OFFSET = 100;
// Worst-case bubble height used only to decide whether it still fits above
// the speaker without being clipped off the top of the viewport.
const ESTIMATED_BUBBLE_HEIGHT = 260;
const BELOW_OFFSET = 24;
const PORTRAIT_SIZE = 72;
const TTS_SIZE = 24;

interface DialoguePanelProps {
  onComplete: (callbackId: string, confirmed?: boolean) => void;
  onDismiss: (callbackId: string) => void;
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "…";
}

function TextToSpeechIcon({ onClick }: { onClick: () => void }) {
  return (
    <Box
      component="img"
      className="ph-no-deadclick"
      src="/images/etiqueta/icon-text-to-speech.svg"
      alt=""
      aria-hidden="true"
      onClick={(e) => {
        // The icon sits inside the clickable content, so its click must not
        // also advance the line.
        e.stopPropagation();
        onClick();
      }}
      sx={{
        width: TTS_SIZE,
        height: TTS_SIZE,
        cursor: "pointer",
        filter: "brightness(0) invert(1)",
        "&:hover": {
          opacity: 0.7,
        },
      }}
    />
  );
}

export function DialoguePanel({ onComplete, onDismiss }: DialoguePanelProps) {
  // A held dialogue stays open in the store but off screen, with no keys.
  const open = useDialogueStore((s) => s.dialogueOpen && !s.dialogueHeld);
  const mode = useDialogueStore((s) => s.dialogueMode);
  const lines = useDialogueStore((s) => s.dialogueLines);
  const currentLine = useDialogueStore((s) => s.dialogueCurrentLine);
  const callbackId = useDialogueStore((s) => s.dialogueCallbackId);
  const dialoguePos = useDialogueStore((s) => s.dialoguePosition);
  const speakerPositions = useDialogueStore((s) => s.dialogueSpeakerPositions);

  const advanceDialogue = useDialogueStore((s) => s.advanceDialogue);
  const closeDialogue = useDialogueStore((s) => s.closeDialogue);
  const { speak } = useAudioAccessibility();

  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // suppresses spurious input immediately after dialogue opens
  const ignoreNextInputRef = useRef(true);
  const charIndexRef = useRef(0);
  const viewport = useCanvasViewport();
  const [cameraTransform, setCameraTransform] = useState<{
    worldViewX: number;
    worldViewY: number;
    zoom: number;
  } | null>(null);

  const line = lines[currentLine];
  const currentText = truncateText(line?.text ?? "", MAX_DIALOGUE_LENGTH);
  const speaker: SpeakerId | null = line?.speaker ?? null;
  const mood: Mood = line?.mood ?? "neutral_calm";
  const isLastLine = currentLine === lines.length - 1;
  // A speaker with a place of its own, like Marli, gets the bubble on its
  // lines. Every other line points where the dialogue was asked for.
  const speakerPos =
    (speaker ? speakerPositions[speaker] : undefined) ?? dialoguePos;
  // Without a place, like Rodrigo, the bubble shows at the top of the
  // screen with no tail.
  const unanchored = speakerPos === null;

  const positioning = useMemo(() => {
    if (!speakerPos || !cameraTransform) {
      return {
        outerStyle: {
          position: "absolute" as const,
          top: 24,
          left: "50%" as const,
          transform: "translateX(-50%)",
        },
        triangleLeft: null,
        direction: "above" as const,
      };
    }

    const { worldViewX, worldViewY, zoom } = cameraTransform;
    // Coordinates below are local to a wrapper sized/positioned to match the
    // canvas's displayed (possibly letterboxed) rect — see the render below
    // — so they only need the canvas-to-CSS-pixel scale, not its offset.
    const screenX = (speakerPos.x - worldViewX) * zoom * viewport.scaleX;
    const screenY = (speakerPos.y - worldViewY) * zoom * viewport.scaleY;

    const minLeft = BUBBLE_HALF + VIEWPORT_MARGIN;
    const maxLeft = viewport.width - BUBBLE_HALF - VIEWPORT_MARGIN;
    const clampedLeft = Math.max(minLeft, Math.min(screenX, maxLeft));
    const bubbleLeftEdge = clampedLeft - BUBBLE_HALF;
    const ratio = (screenX - bubbleLeftEdge) / BUBBLE_MAX_WIDTH;
    const triangleLeft = Math.round(Math.max(15, Math.min(ratio * 100, 85)));

    const headOffset = HEAD_OFFSET * zoom * viewport.scaleY;
    const belowOffset = BELOW_OFFSET * zoom * viewport.scaleY;

    // Not enough room above the speaker's head to fit the bubble without it
    // being clipped off the top of the viewport (e.g. interactions near the
    // top of the map) — flip it to appear below the speaker instead.
    const spaceNeededAbove =
      headOffset + TRIANGLE_HEIGHT + ESTIMATED_BUBBLE_HEIGHT + VIEWPORT_MARGIN;

    if (screenY < spaceNeededAbove) {
      const topRaw = screenY + belowOffset + TRIANGLE_HEIGHT;
      const top = Math.min(
        viewport.height - VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, topRaw),
      );

      return {
        outerStyle: {
          position: "absolute" as const,
          left: Math.round(clampedLeft),
          top: Math.round(top),
          transform: "translateX(-50%)",
        },
        triangleLeft,
        direction: "below" as const,
      };
    }

    const bottom = Math.min(
      viewport.height - VIEWPORT_MARGIN,
      Math.max(
        VIEWPORT_MARGIN,
        viewport.height - (screenY - TRIANGLE_HEIGHT - headOffset),
      ),
    );

    return {
      outerStyle: {
        position: "absolute" as const,
        left: Math.round(clampedLeft),
        bottom: Math.round(bottom),
        transform: "translateX(-50%)",
      },
      triangleLeft,
      direction: "above" as const,
    };
  }, [speakerPos, cameraTransform, viewport]);

  useLayoutEffect(() => {
    if (!open) {
      setCameraTransform(null);
      return;
    }
    // EventBus replays the last camera-sync payload synchronously here,
    // so the bubble's first paint already has the settled camera state
    // instead of flashing at the fallback position for a frame.
    return EventBus.on("dialogue:camera-sync", (data) => {
      setCameraTransform(data);
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setDisplayedText("");
    setIsTyping(true);
    charIndexRef.current = 0;

    const typeNext = () => {
      if (charIndexRef.current < currentText.length) {
        setDisplayedText(currentText.slice(0, charIndexRef.current + 1));
        charIndexRef.current++;
        typingTimerRef.current = setTimeout(typeNext, TYPING_SPEED);
      } else {
        setIsTyping(false);
      }
    };

    typingTimerRef.current = setTimeout(typeNext, TYPING_SPEED);

    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [open, currentText]);

  useEffect(() => {
    if (!open) {
      ignoreNextInputRef.current = true;
      return;
    }

    const timer = setTimeout(() => {
      ignoreNextInputRef.current = false;
    }, 60);

    return () => clearTimeout(timer);
  }, [open]);

  const skipTyping = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setDisplayedText(currentText);
    setIsTyping(false);
  }, [currentText]);

  const handleAdvance = useCallback(() => {
    if (ignoreNextInputRef.current) return;
    if (isTyping) {
      skipTyping();
      return;
    }
    if (isLastLine) {
      onComplete(callbackId);
      advanceDialogue();
      return;
    }
    advanceDialogue();
  }, [
    isTyping,
    skipTyping,
    advanceDialogue,
    isLastLine,
    callbackId,
    onComplete,
  ]);

  const handleDismiss = useCallback(() => {
    onDismiss(callbackId);
    closeDialogue();
  }, [closeDialogue, callbackId, onDismiss]);

  useEffect(() => {
    if (!open) return;

    const handler = (e: KeyboardEvent) => {
      if (
        e.key === " " ||
        e.key === "Enter" ||
        e.key === "e" ||
        e.key === "E"
      ) {
        e.preventDefault();
        e.stopPropagation();
        handleAdvance();
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        // A held key repeats. Only a new press skips, so the ESC held to
        // skip a video in a call does not skip the lines after it.
        if (!e.repeat) handleDismiss();
      }
    };

    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [open, handleAdvance, handleDismiss]);

  if (!open || mode !== "dialogue") return null;

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        sx={{
          ...positioning.outerStyle,
          maxWidth: "min(900px, 90vw)",
          width: "min(900px, 90vw)",
          pointerEvents: "auto",
          zIndex: UI_LAYERS.IN_WORLD,
        }}
      >
        <Box
          role="dialog"
          aria-live="polite"
          sx={{
            position: "relative",
            bgcolor: tc("card"),
            border: `1px solid ${TERMINAL_INPUT_BORDER}`,
            borderRadius: TERMINAL_RADIUS.lg,
            px: { xs: "20px", sm: "40px" },
            py: "32px",
            maxWidth: "min(862px, 90vw)",
            width: "100%",
            overflow: "visible",
            color: tc("foreground"),
          }}
        >
          <DialogueContent
            speaker={speaker}
            mood={mood}
            text={displayedText}
            isLastLine={isLastLine}
            onAdvance={handleAdvance}
            onSpeak={() => currentText && speak(currentText)}
          />
          <Box
            sx={{
              display: unanchored ? "none" : "block",
              position: "absolute",
              // Overlaps the box's edge by a couple px so sub-pixel rounding
              // of the (zoom-scaled) position never leaves a hairline gap
              // between the box border and the triangle's point.
              ...(positioning.direction === "below"
                ? {
                    top: -(TRIANGLE_HEIGHT - 2),
                    borderBottom: `${TRIANGLE_HEIGHT}px solid ${tc("card")}`,
                  }
                : {
                    bottom: -(TRIANGLE_HEIGHT - 2),
                    borderTop: `${TRIANGLE_HEIGHT}px solid ${tc("card")}`,
                  }),
              ...(positioning.triangleLeft !== null
                ? {
                    left: `${positioning.triangleLeft}%`,
                    transform: "translateX(-20%)",
                  }
                : { right: 40 }),
              width: 0,
              height: 0,
              borderLeft: "24px solid transparent",
              borderRight: "24px solid transparent",
            }}
          />
        </Box>
      </Box>
    </CanvasViewportLayer>
  );
}

/**
 * The speaker's portrait for the line's mood. Until the file exists, or when
 * it fails to load, the speaker's initials stand in for it.
 */
function SpeakerPortrait({
  speaker,
  mood,
}: {
  speaker: SpeakerId;
  mood: Mood;
}) {
  const src = portraitPath(speaker, mood);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const frame = {
    flexShrink: 0,
    width: PORTRAIT_SIZE,
    height: PORTRAIT_SIZE,
    border: `2px solid ${tc("electric", 0.6)}`,
    borderRadius: TERMINAL_RADIUS.md,
    bgcolor: tc("card"),
    boxShadow: TERMINAL_SHADOWS.glow,
  };

  if (failedSrc === src) {
    return (
      <Box
        aria-hidden
        sx={{
          ...frame,
          display: "grid",
          placeItems: "center",
          fontFamily: TERMINAL_FONTS.pixel,
          fontSize: "12px",
          color: tc("accent"),
        }}
      >
        {speakerInitials(SPEAKER_NAMES[speaker])}
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt=""
      aria-hidden="true"
      onError={() => setFailedSrc(src)}
      sx={{ ...frame, objectFit: "cover" }}
    />
  );
}

/**
 * The line's content in a grid. Marli's portrait stands left of the text, with
 * her name above it. Sof-IA and Rodrigo stand right of the text, with their
 * names below. CONTINUAR stays bottom left, and the speak icon top right.
 */
function DialogueContent({
  speaker,
  mood,
  text,
  isLastLine,
  onAdvance,
  onSpeak,
}: {
  speaker: SpeakerId | null;
  mood: Mood;
  text: string;
  isLastLine: boolean;
  onAdvance: () => void;
  onSpeak: () => void;
}) {
  const side = speaker ? SPEAKER_SIDE[speaker] : null;
  const figureColumn = side === "right" ? 2 : 1;
  const textColumn = side === "left" ? 2 : 1;
  const gridColumns =
    side === "left"
      ? { xs: "96px 1fr", sm: "128px 1fr" }
      : side === "right"
        ? { xs: "1fr 96px", sm: "1fr 128px" }
        : "1fr";

  return (
    <Box
      data-side={side ?? undefined}
      onClick={onAdvance}
      sx={{
        display: "grid",
        gridTemplateColumns: gridColumns,
        columnGap: "24px",
        rowGap: "16px",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      {speaker && (
        <Typography
          sx={{
            gridRow: side === "left" ? 1 : 3,
            gridColumn: figureColumn,
            justifySelf: "center",
            textAlign: "center",
            fontFamily: TERMINAL_FONTS.sans,
            fontWeight: 600,
            fontSize: "14px",
            lineHeight: 1.3,
            color: tc("accent"),
          }}
        >
          {SPEAKER_NAMES[speaker]}
        </Typography>
      )}
      {speaker && (
        <Box
          sx={{
            gridRow: 2,
            gridColumn: figureColumn,
            justifySelf: "center",
          }}
        >
          <SpeakerPortrait speaker={speaker} mood={mood} />
        </Box>
      )}
      <Typography
        sx={{
          gridRow: 2,
          gridColumn: textColumn,
          alignSelf: "center",
          minWidth: 0,
          m: 0,
          minHeight: "3em",
          fontFamily: TERMINAL_FONTS.sans,
          fontSize: "18px",
          lineHeight: 1.5,
          color: tc("foreground"),
        }}
      >
        {text}
      </Typography>
      <Box
        sx={{
          gridRow: 3,
          gridColumn: 1,
          justifySelf: "start",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <ArrowRight sx={{ fontSize: 24, color: tc("accent") }} />
        <Typography
          sx={{
            fontFamily: TERMINAL_FONTS.pixel,
            fontSize: "11px",
            color: tc("accent"),
          }}
        >
          {isLastLine ? "FECHAR" : "CONTINUAR"}
        </Typography>
      </Box>
      <Box
        sx={{
          gridRow: 1,
          gridColumn: speaker ? 2 : 1,
          justifySelf: "end",
        }}
      >
        <TextToSpeechIcon onClick={onSpeak} />
      </Box>
    </Box>
  );
}
