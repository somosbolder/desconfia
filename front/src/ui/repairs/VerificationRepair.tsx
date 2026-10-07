"use client";

import { Box } from "@mui/material";

import { RepairHeader } from "./primitives";
import { rc } from "./repairTokens";
import type { RepairPanelProps } from "./types";

// Placeholder until this terminal is implemented in its own issue.
export function VerificationRepair({ content }: RepairPanelProps) {
  const { terminal, title } = content.verification;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <RepairHeader terminal={terminal} title={title} />
      <Box component="p" sx={{ m: 0, color: rc("mutedForeground") }}>
        Reparo em construção.
      </Box>
    </Box>
  );
}
