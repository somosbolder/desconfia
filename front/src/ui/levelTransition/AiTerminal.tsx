"use client";

import AddCommentOutlined from "@mui/icons-material/AddCommentOutlined";
import CloseIcon from "@mui/icons-material/Close";
import FolderOpenOutlined from "@mui/icons-material/FolderOpenOutlined";
import HelpOutlineOutlined from "@mui/icons-material/HelpOutlineOutlined";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import MemoryOutlined from "@mui/icons-material/MemoryOutlined";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined";
import { Box, IconButton } from "@mui/material";
import { type ComponentType, useEffect, useRef, useState } from "react";

import type { AiChatBundle, AiChatContent } from "@/shared/aiChat/content";
import { speakerInitials } from "@/shared/dialogue/speakerLine";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import {
  type RepairKeyHandler,
  RepairKeysProvider,
  useCapturedKeys,
  useRepairKeys,
} from "@/ui/repairs/RepairKeys";
import {
  TerminalPanel,
  type TerminalPanelKind,
} from "@/ui/terminal/TerminalPanels";
import {
  AiMessage,
  DraftCard,
  NewsCard,
  PlayerMessage,
  SofiaAvatar,
  SystemCard,
  TerminalButton,
} from "@/ui/terminal/TerminalParts";
import {
  TERMINAL_ANIMATIONS,
  TERMINAL_BACKGROUND,
  TERMINAL_BORDER,
  TERMINAL_FONTS,
  TERMINAL_INPUT_BORDER,
  TERMINAL_RADIUS,
  TERMINAL_SCANLINES,
  TERMINAL_SIDEBAR_BORDER,
  tc,
} from "@/ui/terminal/terminalTokens";
import { UI_LAYERS } from "@/ui/theme/tokens";

/**
 * Where the conversation is. "mission": the mission card. "request": the
 * player's request waits to be sent. "answer": the AI's flawed draft.
 * "analysis": the doubt, the AI's admission and the way to the level.
 */
type Step = "mission" | "request" | "answer" | "analysis";

const NEXT_STEP: Record<Exclude<Step, "analysis">, Step> = {
  mission: "request",
  request: "answer",
  answer: "analysis",
};

/**
 * The Sof-IA terminal the office computer opens, over the whole canvas.
 * Each step of the conversation waits for a button or ENTER, and the last
 * one hands control to `onConfirm`. ESC closes the open panel first, then
 * the terminal, through `onClose`.
 */
export function AiTerminal({
  content,
  onConfirm,
  onClose,
}: {
  content: AiChatBundle;
  onConfirm: () => void;
  onClose: () => void;
}) {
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
        aria-label={content.chat.terminal.label}
        tabIndex={-1}
        sx={{
          position: "absolute",
          inset: 0,
          zIndex: UI_LAYERS.FULLSCREEN,
          display: "flex",
          overflow: "hidden",
          pointerEvents: "auto",
          background: TERMINAL_BACKGROUND,
          color: tc("foreground"),
          fontFamily: TERMINAL_FONTS.sans,
          outline: "none",
          "&::after": {
            content: '""',
            position: "absolute",
            inset: 0,
            zIndex: 3,
            pointerEvents: "none",
            background: TERMINAL_SCANLINES,
          },
        }}
      >
        <RepairKeysProvider handlerRef={handlerRef}>
          <TerminalBody
            content={content}
            onConfirm={onConfirm}
            onClose={onClose}
          />
        </RepairKeysProvider>
      </Box>
    </CanvasViewportLayer>
  );
}

function TerminalBody({
  content,
  onConfirm,
  onClose,
}: {
  content: AiChatBundle;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { chat } = content;
  const [step, setStep] = useState<Step>("mission");
  const [panel, setPanel] = useState<TerminalPanelKind | null>(null);
  // A new conversation remounts the stream, so its lines animate again.
  const [conversation, setConversation] = useState(0);
  const streamRef = useRef<HTMLDivElement>(null);

  const advance = () => {
    if (step === "analysis") onConfirm();
    else setStep(NEXT_STEP[step]);
  };

  const restart = () => {
    setPanel(null);
    setStep("mission");
    setConversation((n) => n + 1);
  };

  useRepairKeys((e) => {
    if (panel) {
      if (e.key !== "Escape") return false;
      e.preventDefault();
      setPanel(null);
      return true;
    }
    if (e.key !== "Enter") return false;
    e.preventDefault();
    advance();
    return true;
  });

  // Each step adds lines at the bottom, so the stream follows them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per step
  useEffect(() => {
    const el = streamRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [step, conversation]);

  const answered = step === "answer" || step === "analysis";

  return (
    <>
      <Sidebar chat={chat} onRestart={restart} onOpen={setPanel} />

      <Box
        sx={{
          display: "flex",
          flex: 1,
          minWidth: 0,
          flexDirection: "column",
        }}
      >
        <Header chat={chat} onClose={onClose} />

        <Box ref={streamRef} sx={{ flex: 1, overflowY: "auto" }}>
          <Box
            key={conversation}
            sx={{
              mx: "auto",
              maxWidth: 768,
              display: "flex",
              flexDirection: "column",
              gap: 3,
              px: 2,
              py: 4,
            }}
          >
            <NewsCard {...chat.news} />

            <SystemCard
              tone="warning"
              icon={WarningAmberOutlined}
              label={chat.mission.label}
              title={chat.mission.title}
            >
              <CardDetail>{chat.mission.detail}</CardDetail>
              <Box sx={{ mt: 2 }}>
                <TerminalButton
                  onClick={advance}
                  disabled={step !== "mission"}
                  arrow={step === "mission"}
                >
                  {step === "mission"
                    ? chat.mission.start
                    : chat.mission.started}
                </TerminalButton>
              </Box>
            </SystemCard>

            {answered && (
              <>
                <PlayerMessage
                  label={chat.speakers.playerLabel}
                  initials={speakerInitials(chat.speakers.player)}
                >
                  {chat.request}
                </PlayerMessage>
                <AiMessage label={chat.speakers.aiLabel}>
                  <p>{chat.answerIntro}</p>
                </AiMessage>
                <AiMessage label={chat.speakers.aiLabel} wide>
                  <DraftCard title={chat.draftTitle} sentences={chat.draft} />
                </AiMessage>
              </>
            )}

            {step === "analysis" && (
              <>
                <PlayerMessage
                  label={chat.speakers.playerLabel}
                  initials={speakerInitials(chat.speakers.player)}
                >
                  {chat.doubt}
                </PlayerMessage>
                <AiMessage label={chat.speakers.aiLabel}>
                  {chat.admission.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </AiMessage>
                <SystemCard
                  tone="electric"
                  icon={MemoryOutlined}
                  label={chat.analysis.label}
                  title={chat.analysis.title}
                >
                  <Box sx={{ mt: 2 }}>
                    <TerminalButton onClick={onConfirm} arrow>
                      {chat.analysis.enter}
                    </TerminalButton>
                  </Box>
                </SystemCard>
              </>
            )}
          </Box>
        </Box>

        <BottomBar chat={chat} step={step} onReply={advance} />
      </Box>

      {panel && (
        <TerminalPanel
          kind={panel}
          content={content}
          onClose={() => setPanel(null)}
        />
      )}
    </>
  );
}

function CardDetail({ children }: { children: string }) {
  return (
    <Box
      component="p"
      sx={{
        mt: 0.5,
        mb: 0,
        fontSize: "0.875rem",
        color: tc("mutedForeground"),
      }}
    >
      {children}
    </Box>
  );
}

function Sidebar({
  chat,
  onRestart,
  onOpen,
}: {
  chat: AiChatContent;
  onRestart: () => void;
  onOpen: (panel: TerminalPanelKind) => void;
}) {
  const items: {
    label: string;
    icon: ComponentType<{ sx?: object }>;
    onClick: () => void;
  }[] = [
    { label: chat.nav.restart, icon: AddCommentOutlined, onClick: onRestart },
    {
      label: chat.nav.history,
      icon: HistoryOutlined,
      onClick: () => onOpen("history"),
    },
    {
      label: chat.nav.sources,
      icon: FolderOpenOutlined,
      onClick: () => onOpen("sources"),
    },
    {
      label: chat.nav.progress,
      icon: RouteOutlined,
      onClick: () => onOpen("progress"),
    },
    {
      label: chat.nav.help,
      icon: HelpOutlineOutlined,
      onClick: () => onOpen("help"),
    },
  ];

  return (
    <Box
      component="aside"
      sx={{
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        gap: 1,
        width: { xs: 72, lg: 240 },
        alignItems: { xs: "center", lg: "stretch" },
        py: 2,
        px: { xs: 0, lg: 1.5 },
        borderRight: `1px solid ${TERMINAL_SIDEBAR_BORDER}`,
        bgcolor: tc("sidebar"),
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          mb: 2,
          px: { lg: 1 },
        }}
      >
        <SofiaAvatar />
        <Box
          component="span"
          sx={{
            display: { xs: "none", lg: "block" },
            fontFamily: TERMINAL_FONTS.pixel,
            fontSize: "10px",
          }}
        >
          {chat.terminal.brand}
        </Box>
      </Box>

      <Box
        component="nav"
        sx={{ display: "flex", flexDirection: "column", gap: 1 }}
      >
        {items.map(({ label, icon: Icon, onClick }) => (
          <Box
            component="button"
            type="button"
            key={label}
            aria-label={label}
            title={label}
            onClick={onClick}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: { xs: "center", lg: "flex-start" },
              gap: 1.5,
              minHeight: 44,
              px: { xs: 1.5, lg: 1.5 },
              py: 1,
              border: "none",
              borderRadius: TERMINAL_RADIUS.md,
              bgcolor: "transparent",
              color: tc("mutedForeground"),
              font: "inherit",
              fontSize: "0.875rem",
              textAlign: "left",
              cursor: "pointer",
              transition: "background-color 0.15s, color 0.15s",
              "&:hover": { bgcolor: tc("muted"), color: tc("foreground") },
              "&:focus-visible": {
                outline: `1px solid ${tc("electric")}`,
                outlineOffset: -1,
              },
            }}
          >
            <Icon sx={{ fontSize: 20, flexShrink: 0 }} />
            <Box
              component="span"
              sx={{ display: { xs: "none", lg: "inline" } }}
            >
              {label}
            </Box>
          </Box>
        ))}
      </Box>

      <Box
        component="p"
        sx={{
          mt: "auto",
          mb: 0,
          px: 1.5,
          display: { xs: "none", lg: "block" },
          fontSize: "0.6875rem",
          lineHeight: 1.4,
          color: tc("mutedForeground"),
        }}
      >
        {chat.terminal.disclaimer}
      </Box>
    </Box>
  );
}

function Header({
  chat,
  onClose,
}: {
  chat: AiChatContent;
  onClose: () => void;
}) {
  const { terminal, modules } = chat;

  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 2,
        rowGap: 1,
        px: 2,
        py: 1.5,
        borderBottom: `1px solid ${TERMINAL_BORDER}`,
        bgcolor: tc("background", 0.6),
        backdropFilter: "blur(8px)",
      }}
    >
      <Box
        component="h1"
        sx={{
          m: 0,
          fontFamily: TERMINAL_FONTS.pixel,
          fontSize: "11px",
          fontWeight: 400,
          lineHeight: 1.5,
        }}
      >
        {terminal.title}{" "}
        <Box component="span" sx={{ color: tc("electric") }}>
          {"//"}
        </Box>{" "}
        {terminal.subtitle}
        <Box
          component="span"
          aria-hidden
          sx={{ color: tc("accent"), animation: TERMINAL_ANIMATIONS.blink }}
        >
          _
        </Box>
      </Box>

      <Box
        component="span"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 1,
          px: 1.25,
          py: 0.25,
          borderRadius: "9999px",
          border: `1px solid ${tc("warning", 0.4)}`,
          fontSize: "0.75rem",
          color: tc("warning"),
        }}
      >
        <Box
          component="span"
          aria-hidden
          sx={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: tc("warning"),
            animation: TERMINAL_ANIMATIONS.pulse,
          }}
        />
        {terminal.status}
      </Box>

      <Box
        component="span"
        sx={{
          display: { xs: "none", md: "inline" },
          fontSize: "0.75rem",
          color: tc("mutedForeground"),
        }}
      >
        {terminal.missionPrefix}{" "}
        <Box component="strong" sx={{ color: tc("foreground") }}>
          {terminal.missionName}
        </Box>{" "}
        · {terminal.company}
      </Box>

      <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1.5 }}>
        {/* No module is restored before the archive, so every light is off. */}
        <Box aria-hidden sx={{ display: "flex", gap: 0.5 }}>
          {modules.map((name) => (
            <Box
              key={name}
              title={name}
              sx={{
                width: 20,
                height: 12,
                border: `1px solid ${TERMINAL_BORDER}`,
                bgcolor: tc("muted"),
              }}
            />
          ))}
        </Box>
        <Box
          component="span"
          sx={{
            fontFamily: TERMINAL_FONTS.mono,
            fontSize: "0.75rem",
            color: tc("success"),
          }}
        >
          0/{modules.length}
        </Box>
        <IconButton
          aria-label={terminal.close}
          onClick={onClose}
          size="small"
          sx={{
            borderRadius: TERMINAL_RADIUS.md,
            color: tc("mutedForeground"),
            "&:hover": { color: tc("foreground"), bgcolor: tc("secondary") },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
}

/**
 * The locked chat input. It shows the request ready to send, or a hint,
 * and the player's reply when the step has one.
 */
function BottomBar({
  chat,
  step,
  onReply,
}: {
  chat: AiChatContent;
  step: Step;
  onReply: () => void;
}) {
  const bar = {
    mission: { text: chat.hints.mission, reply: null },
    request: { text: chat.request, reply: chat.labels.send },
    answer: { text: chat.hints.answer, reply: chat.labels.doubt },
    analysis: { text: chat.hints.analysis, reply: null },
  }[step];

  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        borderTop: `1px solid ${TERMINAL_BORDER}`,
        bgcolor: tc("background", 0.6),
        backdropFilter: "blur(8px)",
      }}
    >
      <Box
        sx={{
          mx: "auto",
          maxWidth: 768,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 2,
          py: 1.5,
          borderRadius: TERMINAL_RADIUS.lg,
          border: `1px solid ${TERMINAL_INPUT_BORDER}`,
          bgcolor: tc("card", 0.7),
        }}
      >
        <Box
          component="span"
          aria-hidden
          sx={{
            fontFamily: TERMINAL_FONTS.pixel,
            fontSize: "0.75rem",
            color: tc("accent"),
          }}
        >
          &gt;
        </Box>
        <LockOutlined
          sx={{ fontSize: 16, flexShrink: 0, color: tc("mutedForeground") }}
        />
        <Box
          component="p"
          aria-live="polite"
          sx={{
            flex: 1,
            m: 0,
            fontSize: "0.875rem",
            color:
              step === "request" ? tc("foreground") : tc("mutedForeground"),
          }}
        >
          {bar.text}
        </Box>
        {bar.reply && (
          <TerminalButton size="sm" onClick={onReply}>
            {bar.reply}
          </TerminalButton>
        )}
      </Box>
      <Box
        component="p"
        sx={{
          mx: "auto",
          mt: 1,
          mb: 0,
          maxWidth: 768,
          textAlign: "center",
          fontSize: "0.6875rem",
          color: tc("mutedForeground"),
        }}
      >
        {chat.terminal.footer}
      </Box>
    </Box>
  );
}
