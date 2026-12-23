"use client";

import ArrowRight from "@mui/icons-material/ArrowRight";
import { Box, Typography } from "@mui/material";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useAudioAccessibility } from "@/lib/audio";
import {
  MAX_DIALOGUE_LENGTH,
  type Mood,
  portraitPath,
  SPEAKER_NAMES,
  type SpeakerId,
  speakerInitials,
} from "@/shared/dialogue/speakerLine";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { useDialogueStore } from "@/ui/state/dialogue-store";
import {
  TERMINAL_FONTS,
  TERMINAL_RADIUS,
  TERMINAL_SHADOWS,
  tc,
} from "@/ui/terminal/terminalTokens";
import { UI_LAYERS } from "@/ui/theme/tokens";

const TYPING_SPEED = 30;
const PORTRAIT_SIZE = 128;
const TTS_SIZE = 36;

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

  const line = lines[currentLine];
  const currentText = truncateText(line?.text ?? "", MAX_DIALOGUE_LENGTH);
  const speaker: SpeakerId | null = line?.speaker ?? null;
  const mood: Mood = line?.mood ?? "neutral_calm";
  const isLastLine = currentLine === lines.length - 1;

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

  const boxRef = useRef<HTMLDivElement>(null);
  const setDialogueBottom = useDialogueStore((s) => s.setDialogueBottom);
  const visible = open && mode === "dialogue";

  // The box grows with its text and with a narrow canvas, so its end is
  // measured. The badge popup shows below it.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!visible || !box) return;
    const measure = () => setDialogueBottom(box.offsetTop + box.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => {
      observer.disconnect();
      setDialogueBottom(null);
    };
  }, [visible, setDialogueBottom]);

  if (!visible) return null;

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        ref={boxRef}
        sx={{
          position: "absolute",
          top: 24,
          left: "50%",
          transform: "translateX(-50%)",
          maxWidth: "min(1300px, 130vw)",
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
            border: `2px solid ${tc("accent")}`,
            borderRadius: TERMINAL_RADIUS.lg,
            px: { xs: "20px", sm: "30px" },
            py: "20px",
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
 * The line's content in a grid. The speaker's portrait stands left of the
 * text, with the name above it. The speak icon sits top right, and CONTINUAR
 * bottom right. A narration line has no portrait, so its text takes the whole
 * width.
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
  // Beside the portrait when there is one, otherwise the only column.
  const contentColumn = speaker ? 2 : 1;

  return (
    <Box
      onClick={onAdvance}
      sx={{
        display: "grid",
        gridTemplateColumns: speaker ? `${PORTRAIT_SIZE}px 1fr` : "1fr",
        columnGap: "24px",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      {speaker && (
        <Typography
          sx={{
            gridRow: 1,
            gridColumn: 1,
            justifySelf: "center",
            textAlign: "center",
            fontFamily: TERMINAL_FONTS.sans,
            fontWeight: 600,
            fontSize: "18px",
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
            gridColumn: 1,
            justifySelf: "center",
          }}
        >
          <SpeakerPortrait speaker={speaker} mood={mood} />
        </Box>
      )}
      <Typography
        sx={{
          px: 1,
          gridRow: 2,
          gridColumn: contentColumn,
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
          gridColumn: contentColumn,
          justifySelf: "end",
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
          gridColumn: contentColumn,
          justifySelf: "end",
        }}
      >
        <TextToSpeechIcon onClick={onSpeak} />
      </Box>
    </Box>
  );
}
