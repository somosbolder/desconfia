"use client";

import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { Box, IconButton } from "@mui/material";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import {
  type DialogueLine,
  SPEAKER_NAMES,
  speakerInitials,
} from "@/shared/dialogue/speakerLine";
import type { RepairSources } from "@/shared/repairs/content";
import type { TerminalFrame, TerminalHelp } from "@/shared/terminal/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { PersonBadge, SofiaAvatar } from "./TerminalParts";
import {
  TERMINAL_BORDER,
  TERMINAL_FONTS,
  TERMINAL_RADIUS,
  tc,
} from "./terminalTokens";

export type TerminalPanelKind = "history" | "sources" | "progress" | "help";

/** What the sidebar panels of a terminal show. */
export interface TerminalPanelContent {
  frame: TerminalFrame;
  /** Lines of the Histórico, oldest first. */
  history: readonly DialogueLine[];
  sources: RepairSources;
  help: TerminalHelp;
}

/** The panel a sidebar entry opens, over the terminal. */
export function TerminalPanel({
  kind,
  content,
  onClose,
}: {
  kind: TerminalPanelKind;
  content: TerminalPanelContent;
  onClose: () => void;
}) {
  const { frame, history, sources, help } = content;
  const { panels } = frame;
  const panel = {
    history: {
      title: panels.history.title,
      description: panels.history.description,
      body:
        history.length > 0 ? (
          <SpeakerLog lines={history} frame={frame} />
        ) : (
          <EmptyNote>{panels.history.empty}</EmptyNote>
        ),
    },
    sources: {
      title: panels.sources.title,
      description: panels.sources.description,
      body: <SourceList sources={sources} note={panels.sources.note} />,
    },
    progress: {
      title: panels.progress.title,
      description: panels.progress.description,
      body: <MissionProgressList empty={panels.progress.empty} />,
    },
    help: {
      title: panels.help.title,
      description: help.description,
      body: <HelpList items={help.items} />,
    },
  }[kind];

  return (
    <PanelFrame
      title={panel.title}
      description={panel.description}
      closeLabel={panels.close}
      // The latest lines are the ones the player comes back for.
      scrollToEnd={kind === "history"}
      onClose={onClose}
    >
      {panel.body}
    </PanelFrame>
  );
}

function PanelFrame({
  title,
  description,
  closeLabel,
  scrollToEnd = false,
  onClose,
  children,
}: {
  title: string;
  description: string;
  closeLabel: string;
  scrollToEnd?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.focus();
    if (scrollToEnd) panel.scrollTop = panel.scrollHeight;
  }, [scrollToEnd]);

  return (
    <Box
      onClick={onClose}
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: tc("shadow", 0.6),
      }}
    >
      <Box
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        sx={{
          position: "relative",
          width: "min(512px, 90%)",
          maxHeight: "85%",
          overflowY: "auto",
          p: 3,
          borderRadius: TERMINAL_RADIUS.lg,
          border: `1px solid ${TERMINAL_BORDER}`,
          bgcolor: tc("background"),
          boxShadow: `0 24px 60px -30px ${tc("shadow", 0.85)}`,
          outline: "none",
        }}
      >
        <IconButton
          aria-label={closeLabel}
          onClick={onClose}
          size="small"
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: tc("mutedForeground"),
            "&:hover": { color: tc("foreground") },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
        <Box
          component="h2"
          id={titleId}
          sx={{
            m: 0,
            pr: 5,
            fontFamily: TERMINAL_FONTS.pixel,
            fontSize: "0.8125rem",
            fontWeight: 400,
            lineHeight: 1.5,
          }}
        >
          {title}
        </Box>
        <Box
          component="p"
          sx={{
            mt: 1,
            mb: 0,
            fontSize: "0.875rem",
            color: tc("mutedForeground"),
          }}
        >
          {description}
        </Box>
        {children && <Box sx={{ mt: 2 }}>{children}</Box>}
      </Box>
    </Box>
  );
}

/**
 * Lines said in the game, to read again. Sof-IA shows her avatar, and a
 * person without art the initials of their name.
 */
function SpeakerLog({
  lines,
  frame,
}: {
  lines: readonly DialogueLine[];
  frame: TerminalFrame;
}) {
  const { speakers } = frame;

  return (
    <Box
      component="ol"
      sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}
    >
      {lines.map((line, index) => {
        const { speaker, text } = line;
        // A line without a speaker is Sof-IA's, as the log has always read it.
        const name = speaker ? SPEAKER_NAMES[speaker] : speakers.ai;
        const isPlayer = speaker === "marli";
        const isAi = speaker === "sofia" || speaker === null;
        const label = isPlayer
          ? speakers.playerLabel
          : isAi
            ? speakers.aiLabel
            : name;
        return (
          <Box
            component="li"
            // A floor can repeat a line, so its place keys it.
            // biome-ignore lint/suspicious/noArrayIndexKey: the log only grows
            key={index}
            sx={{
              display: "flex",
              gap: 1.5,
              p: 1.5,
              borderRadius: TERMINAL_RADIUS.lg,
              border: `1px solid ${TERMINAL_BORDER}`,
            }}
          >
            {isAi ? (
              <SofiaAvatar />
            ) : (
              <PersonBadge
                initials={speakerInitials(name)}
                isPlayer={isPlayer}
              />
            )}
            <Box>
              <Box
                component="p"
                sx={{
                  m: 0,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: isPlayer
                    ? tc("foreground")
                    : isAi
                      ? tc("electric")
                      : tc("warning"),
                }}
              >
                {label}
              </Box>
              <Box component="p" sx={{ mt: 0.5, mb: 0, fontSize: "0.875rem" }}>
                {text}
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function EmptyNote({ children }: { children: string }) {
  return (
    <Box
      component="p"
      sx={{
        m: 0,
        p: 1.5,
        borderRadius: TERMINAL_RADIUS.lg,
        border: `1px dashed ${TERMINAL_BORDER}`,
        fontSize: "0.875rem",
        color: tc("mutedForeground"),
      }}
    >
      {children}
    </Box>
  );
}

/** The level's missions and steps, as the game's side panel lists them. */
function MissionProgressList({ empty }: { empty: string }) {
  const missions = useGameUIStore((s) => s.missions);

  if (missions.length === 0) return <EmptyNote>{empty}</EmptyNote>;

  return (
    <Box
      component="ol"
      sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}
    >
      {missions.map((mission) => {
        const done =
          mission.steps.length > 0 && mission.steps.every((s) => s.done);
        return (
          <Box
            component="li"
            key={mission.missionId}
            sx={{
              p: 1.5,
              borderRadius: TERMINAL_RADIUS.lg,
              border: `1px solid ${done ? tc("success", 0.4) : TERMINAL_BORDER}`,
            }}
          >
            <Box
              component="p"
              sx={{ m: 0, fontSize: "0.875rem", fontWeight: 600 }}
            >
              {mission.title}
            </Box>
            <Box
              component="ul"
              sx={{
                listStyle: "none",
                mt: 1,
                mb: 0,
                p: 0,
                display: "grid",
                gap: 0.5,
                fontSize: "0.875rem",
              }}
            >
              {mission.steps.map((step) => (
                <Box
                  component="li"
                  key={step.infoKey ?? step.text}
                  data-done={step.done}
                  sx={{
                    display: "flex",
                    gap: 1,
                    color: step.done ? tc("foreground") : tc("mutedForeground"),
                  }}
                >
                  <Box
                    component="span"
                    aria-hidden
                    sx={{
                      fontFamily: TERMINAL_FONTS.mono,
                      color: step.done ? tc("success") : tc("mutedForeground"),
                    }}
                  >
                    {step.done ? "✓" : "○"}
                  </Box>
                  {step.text}
                </Box>
              ))}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function SourceList({
  sources,
  note,
}: {
  sources: RepairSources;
  note: string;
}) {
  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      {sources.map((source) => (
        <SourceCard key={source.id} source={source} note={note} />
      ))}
    </Box>
  );
}

/** A source, open by default, with its items and a closing note. */
function SourceCard({
  source,
  note,
}: {
  source: RepairSources[number];
  note: string;
}) {
  const [open, setOpen] = useState(true);

  return (
    <Box
      sx={{
        borderRadius: TERMINAL_RADIUS.md,
        border: `1px solid ${TERMINAL_BORDER}`,
        bgcolor: tc("card", 0.7),
      }}
    >
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        sx={{
          display: "flex",
          width: "100%",
          alignItems: "center",
          gap: 1.5,
          p: 1.5,
          border: "none",
          bgcolor: "transparent",
          color: "inherit",
          font: "inherit",
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <Box
          sx={{
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            width: 36,
            height: 36,
            borderRadius: TERMINAL_RADIUS.sm,
            bgcolor: tc("primary", 0.2),
            color: tc("electric"),
          }}
        >
          <DescriptionOutlined sx={{ fontSize: 16 }} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Box
            component="span"
            sx={{
              display: "block",
              fontFamily: TERMINAL_FONTS.mono,
              fontSize: "0.6875rem",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              color: tc("electric"),
            }}
          >
            {source.code}
          </Box>
          <Box
            component="span"
            sx={{ display: "block", fontSize: "0.875rem", fontWeight: 600 }}
          >
            {source.title}
          </Box>
        </Box>
        <ExpandMore
          sx={{
            fontSize: 18,
            color: tc("mutedForeground"),
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.2s",
          }}
        />
      </Box>
      {open && (
        <Box
          sx={{
            px: 2,
            pt: 1,
            pb: 1.5,
            borderTop: `1px solid ${TERMINAL_BORDER}`,
          }}
        >
          <Box
            component="ul"
            sx={{
              listStyle: "none",
              m: 0,
              p: 0,
              display: "grid",
              gap: 0.75,
              fontSize: "0.875rem",
            }}
          >
            {source.items.map((item) => (
              <Box component="li" key={item} sx={{ display: "flex", gap: 1 }}>
                <Box
                  component="span"
                  aria-hidden
                  sx={{ color: tc("electric") }}
                >
                  •
                </Box>
                {item}
              </Box>
            ))}
          </Box>
          <Box
            component="p"
            sx={{
              mt: 1.5,
              mb: 0,
              fontFamily: TERMINAL_FONTS.mono,
              fontSize: "10px",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              color: tc("mutedForeground"),
            }}
          >
            {note}
          </Box>
        </Box>
      )}
    </Box>
  );
}

function HelpList({ items }: { items: readonly string[] }) {
  return (
    <Box
      component="ul"
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        display: "grid",
        gap: 1,
        fontSize: "0.875rem",
        color: tc("mutedForeground"),
      }}
    >
      {items.map((item) => (
        <Box component="li" key={item} sx={{ display: "flex", gap: 1 }}>
          <Box component="span" aria-hidden>
            •
          </Box>
          {item}
        </Box>
      ))}
    </Box>
  );
}
