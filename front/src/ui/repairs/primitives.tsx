"use client";

import { Box, ButtonBase, type ButtonBaseProps } from "@mui/material";
import type { ReactNode } from "react";

import type { RepairSources } from "@/shared/repairs/content";

import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";

type ButtonVariant = "primary" | "ghost" | "accent";

const BUTTON_VARIANTS = {
  primary: {
    bgcolor: rc("primary"),
    color: rc("primaryForeground"),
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

/** Header every terminal opens with: terminal name, task and instructions. */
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
    <Box component="header" sx={{ flexShrink: 0 }}>
      <Box component="p" sx={{ ...labelXs, m: 0, color: rc("primary") }}>
        {terminal}
      </Box>
      <Box
        component="h3"
        sx={{
          mt: 0.5,
          mb: 0,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "1.25rem",
          fontWeight: 600,
          letterSpacing: "-0.01em",
        }}
      >
        {title}
      </Box>
      {instructions && (
        <Box
          component="p"
          sx={{
            mt: 1,
            mb: 0,
            fontSize: "0.875rem",
            color: rc("mutedForeground"),
          }}
        >
          {instructions}
        </Box>
      )}
    </Box>
  );
}

export function SourcesPanel({ sources }: { sources: RepairSources }) {
  return (
    <Box
      sx={{
        display: "grid",
        gap: 1.5,
        gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
      }}
    >
      {sources.map((s) => (
        <Box
          key={s.id}
          sx={{
            borderRadius: REPAIR_RADIUS.md,
            border: `1px solid ${rc("border")}`,
            bgcolor: rc("card"),
            p: 2,
          }}
        >
          <Box component="p" sx={{ ...labelXs, m: 0, color: rc("primary") }}>
            {s.code}
          </Box>
          <Box
            component="p"
            sx={{
              mt: 0.5,
              mb: 0,
              fontFamily: REPAIR_FONTS.display,
              fontSize: "0.875rem",
              fontWeight: 600,
            }}
          >
            {s.title}
          </Box>
          <Box
            component="ul"
            sx={{
              mt: 1,
              mb: 0,
              p: 0,
              listStyle: "none",
              fontSize: "0.75rem",
              color: rc("mutedForeground"),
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
  );
}
