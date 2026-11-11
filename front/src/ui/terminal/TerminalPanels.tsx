"use client";

import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { Box, IconButton } from "@mui/material";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import type { AiChatBundle } from "@/shared/aiChat/content";
import {
  speakerInitials,
  splitSpeakerLine,
} from "@/shared/dialogue/speakerLine";
import type { RepairSources } from "@/shared/repairs/content";

import { PersonBadge } from "./TerminalParts";
import {
  TERMINAL_BORDER,
  TERMINAL_FONTS,
  TERMINAL_RADIUS,
  tc,
} from "./terminalTokens";

export type TerminalPanelKind = "history" | "sources" | "progress" | "help";

/** The panel a sidebar entry opens, over the conversation. */
export function TerminalPanel({
  kind,
  content,
  onClose,
}: {
  kind: TerminalPanelKind;
  content: AiChatBundle;
  onClose: () => void;
}) {
  const { chat, sources } = content;
  const { title, description } = chat.panels[kind];
  // The investigation progress has no content yet: its description says so.
  const body = {
    history: <BriefingRecord content={content} />,
    sources: <SourceList sources={sources} note={chat.panels.sources.note} />,
    progress: null,
    help: <HelpList items={chat.panels.help.items} />,
  }[kind];

  return (
    <PanelFrame
      title={title}
      description={description}
      closeLabel={chat.panels.close}
      onClose={onClose}
    >
      {body}
    </PanelFrame>
  );
}

function PanelFrame({
  title,
  description,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  description: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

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

/** Rodrigo's briefing, as heard in the office, to read again. */
function BriefingRecord({ content }: { content: AiChatBundle }) {
  const { speakers, briefing } = content.chat;

  return (
    <Box
      component="ol"
      sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}
    >
      {briefing.map((line) => {
        const { speaker, text } = splitSpeakerLine(line);
        const name = speaker ?? "";
        const isPlayer = name === speakers.player;
        return (
          <Box
            component="li"
            key={line}
            sx={{
              display: "flex",
              gap: 1.5,
              p: 1.5,
              borderRadius: TERMINAL_RADIUS.lg,
              border: `1px solid ${TERMINAL_BORDER}`,
            }}
          >
            <PersonBadge initials={speakerInitials(name)} isPlayer={isPlayer} />
            <Box>
              <Box
                component="p"
                sx={{
                  m: 0,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: isPlayer ? tc("foreground") : tc("warning"),
                }}
              >
                {isPlayer ? speakers.playerLabel : name}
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
