"use client";

import { Box, ButtonBase, type ButtonBaseProps } from "@mui/material";
import { type ReactNode, useState } from "react";

import type { RepairSources } from "@/shared/repairs/content";
import {
  TERMINAL_BUTTON_FILL,
  TERMINAL_SHADOWS,
  tc,
} from "@/ui/terminal/terminalTokens";

import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
  SANS_LABELS,
} from "./repairTokens";

type ButtonVariant = "primary" | "ghost" | "accent" | "danger";

const BUTTON_VARIANTS = {
  // The two-tone button of the Sof-IA terminal.
  primary: {
    background: TERMINAL_BUTTON_FILL,
    color: tc("primaryForeground"),
    boxShadow: TERMINAL_SHADOWS.glow,
    "&:hover": { filter: "brightness(1.1)" },
  },
  accent: {
    bgcolor: rc("accent"),
    color: rc("accentForeground"),
    "&:hover": { filter: "brightness(1.1)" },
  },
  ghost: {
    border: `1px solid ${rc("border")}`,
    bgcolor: rc("surface"),
    color: rc("foreground"),
    "&:hover": { borderColor: rc("primary") },
  },
  // An action that throws work away.
  danger: {
    border: `1px solid ${rc("destructive")}`,
    bgcolor: rc("destructive", 0.12),
    color: rc("destructive"),
    "&:hover": { bgcolor: rc("destructive", 0.22) },
  },
} as const;

export function RepairButton({
  variant = "primary",
  sx,
  ...props
}: ButtonBaseProps & { variant?: ButtonVariant }) {
  return (
    <ButtonBase
      {...props}
      sx={[
        {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 1,
          borderRadius: REPAIR_RADIUS.md,
          px: 2.5,
          py: 1.25,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "0.875rem",
          fontWeight: 600,
          letterSpacing: "0.025em",
          transition: "all 150ms",
          ...BUTTON_VARIANTS[variant],
          "&.Mui-disabled": { opacity: 0.4, cursor: "not-allowed" },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}

export function Feedback({
  tone,
  title,
  children,
}: {
  tone: "ok" | "warn";
  title: string;
  children?: ReactNode;
}) {
  const color = tone === "ok" ? "success" : "warning";
  return (
    <Box
      sx={{
        animation: REPAIR_ANIMATIONS.rise,
        borderRadius: REPAIR_RADIUS.md,
        border: `1px solid ${rc(color, 0.5)}`,
        bgcolor: rc(color, 0.1),
        p: 2,
      }}
    >
      <Box
        component="p"
        sx={{
          m: 0,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "0.875rem",
          fontWeight: 600,
          color: rc(color),
        }}
      >
        {title}
      </Box>
      {children && (
        <Box
          sx={{
            mt: 1,
            fontSize: "0.875rem",
            color: rc("foreground", 0.9),
            "& > * + *": { mt: 0.5 },
            "& p": { m: 0 },
          }}
        >
          {children}
        </Box>
      )}
    </Box>
  );
}

// Inline markup of the repair texts: *word* marks the action the player
// takes, and [KEY] draws a keyboard key.
const MARKUP = /(\*[^*]+\*|\[[^\]]+\])/;

const keySx = {
  display: "inline-block",
  minWidth: "1.75em",
  px: 0.75,
  borderRadius: REPAIR_RADIUS.sm,
  border: `1px solid ${rc("border")}`,
  borderBottomWidth: "2px",
  bgcolor: rc("card"),
  fontFamily: REPAIR_FONTS.mono,
  fontSize: "0.75rem",
  lineHeight: 1.6,
  color: rc("foreground"),
  textAlign: "center",
} as const;

export function RichText({ text }: { text: string }) {
  let offset = 0;
  const parts = text.split(MARKUP).map((part) => {
    // The position in the text keys each part, since words can repeat.
    const key = offset;
    offset += part.length;
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return (
        <Box
          component="strong"
          key={key}
          sx={{ color: rc("primary"), fontWeight: 700 }}
        >
          {part.slice(1, -1)}
        </Box>
      );
    }
    if (part.length > 2 && part.startsWith("[") && part.endsWith("]")) {
      return (
        <Box component="kbd" key={key} sx={keySx}>
          {part.slice(1, -1)}
        </Box>
      );
    }
    return part;
  });
  return <>{parts}</>;
}

/**
 * Header every terminal opens with. The instruction is the most visible
 * text on the panel, and the terminal name and task sit above it, smaller.
 */
export function RepairHeader({
  terminal,
  title,
  instructions,
}: {
  terminal: string;
  title: string;
  instructions?: string;
}) {
  return (
    <Box component="header">
      <Box component="p" sx={{ ...labelXs, m: 0, color: rc("primary") }}>
        {terminal}
      </Box>
      <Box
        component="h3"
        sx={{
          mt: 0.5,
          mb: 0,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "1rem",
          fontWeight: 600,
          color: rc("foreground", 0.85),
        }}
      >
        {title}
      </Box>
      {instructions && (
        <Box
          component="p"
          data-testid="repair-instructions"
          sx={{
            mt: 1.5,
            mb: 0,
            borderLeft: `3px solid ${rc("primary")}`,
            borderRadius: REPAIR_RADIUS.md,
            bgcolor: rc("primary", 0.08),
            px: 2,
            py: 1.25,
            fontSize: "1.0625rem",
            lineHeight: 1.5,
            color: rc("foreground"),
          }}
        >
          <RichText text={instructions} />
        </Box>
      )}
    </Box>
  );
}

/**
 * Layout of a terminal stage: the header stays in place and only the body
 * scrolls, so the instruction never leaves the screen.
 */
export function RepairStage({
  header,
  gap = 2.5,
  sansLabels = false,
  children,
}: {
  header: ReactNode;
  gap?: number;
  /** Draws the stage's labels, keys and counts in the sans font. */
  sansLabels?: boolean;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        // Fills the terminal card up to its height, then the body scrolls.
        flex: "1 1 auto",
        minHeight: 0,
        flexDirection: "column",
        gap: 2,
        ...(sansLabels && SANS_LABELS),
      }}
    >
      <Box sx={{ flexShrink: 0, pr: 1 }}>{header}</Box>
      <Box
        sx={{
          display: "flex",
          flex: "1 1 auto",
          minHeight: 0,
          flexDirection: "column",
          gap,
          overflowY: "auto",
          pr: 1,
          // Room for the keyboard cursor outline on the last row.
          pb: 0.5,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

/** Keyboard line of a terminal. Each "·" group stays on one line. */
export function RepairControls({ controls }: { controls: string }) {
  return (
    <Box
      component="p"
      sx={{
        m: 0,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: 2.5,
        rowGap: 0.75,
        fontSize: "0.8125rem",
        color: rc("mutedForeground"),
      }}
    >
      {controls.split("·").map((group) => (
        <Box
          component="span"
          key={group}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            whiteSpace: "nowrap",
          }}
        >
          <RichText text={group.trim()} />
        </Box>
      ))}
    </Box>
  );
}

/**
 * The sources as tabs, one open at a time, so they do not crowd the task.
 * `follow` opens the source the player is working with, and a click on a
 * tab opens any of them.
 */
export function SourcesPanel({
  sources,
  follow,
}: {
  sources: RepairSources;
  follow?: string;
}) {
  const isSource = (id?: string) => sources.some((s) => s.id === id);
  const [open, setOpen] = useState<{ id?: string; follow?: string }>({
    id: isSource(follow) ? follow : sources[0]?.id,
    follow,
  });
  if (open.follow !== follow) {
    setOpen({ id: isSource(follow) ? follow : open.id, follow });
  }

  return (
    <Box component="section" aria-label="Fontes">
      <Box
        role="tablist"
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${sources.length}, minmax(0, 1fr))`,
          gap: 1,
        }}
      >
        {sources.map((s) => {
          const selected = s.id === open.id;
          return (
            <ButtonBase
              key={s.id}
              role="tab"
              id={`source-tab-${s.id}`}
              aria-selected={selected}
              aria-controls={`source-panel-${s.id}`}
              onClick={() => setOpen((o) => ({ ...o, id: s.id }))}
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "flex-start",
                gap: 0.25,
                borderRadius: REPAIR_RADIUS.md,
                border: "1px solid",
                px: 1.5,
                py: 1,
                textAlign: "left",
                transition: "all 150ms",
                ...(selected
                  ? {
                      borderColor: rc("primary"),
                      bgcolor: rc("primary", 0.12),
                      color: rc("foreground"),
                    }
                  : {
                      borderColor: rc("border"),
                      bgcolor: rc("card"),
                      color: rc("mutedForeground"),
                      "&:hover": { color: rc("foreground") },
                    }),
              }}
            >
              <Box
                component="span"
                sx={{
                  ...labelXs,
                  color: selected ? rc("primary") : rc("mutedForeground"),
                }}
              >
                {s.code}
              </Box>
              <Box
                component="span"
                sx={{
                  fontFamily: REPAIR_FONTS.display,
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                }}
              >
                {s.title}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
      {/* Every panel shares one grid cell, so a tab change keeps the height. */}
      <Box
        sx={{
          mt: 1,
          display: "grid",
          borderRadius: REPAIR_RADIUS.md,
          border: `1px solid ${rc("border")}`,
          bgcolor: rc("card"),
          px: 2,
          py: 1.5,
        }}
      >
        {sources.map((s) => (
          <Box
            key={s.id}
            role="tabpanel"
            id={`source-panel-${s.id}`}
            aria-labelledby={`source-tab-${s.id}`}
            sx={{
              gridArea: "1 / 1",
              visibility: s.id === open.id ? "visible" : "hidden",
            }}
          >
            <Box
              component="ul"
              sx={{
                m: 0,
                p: 0,
                listStyle: "none",
                fontSize: "0.875rem",
                lineHeight: 1.5,
                color: rc("foreground", 0.9),
                "& > li + li": { mt: 0.5 },
              }}
            >
              {s.items.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
