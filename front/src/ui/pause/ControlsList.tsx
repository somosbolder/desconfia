"use client";

import { Box } from "@mui/material";

import { REPAIR_FONTS, REPAIR_RADIUS, rc } from "@/ui/repairs/repairTokens";

const CONTROLS = [
  { key: "W A S D ou setas", action: "Andar, subir, descer" },
  { key: "ESPAÇO", action: "Pular" },
  { key: "E", action: "Interagir" },
  { key: "TAB", action: "Mochila" },
  { key: "B", action: "Conquistas" },
  { key: "ESC", action: "Pausar ou fechar" },
];

/** The keys of the game, each with what it does, in two columns if they fit. */
export function ControlsList() {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
        columnGap: 2,
        rowGap: 1,
      }}
    >
      {CONTROLS.map(({ key, action }) => (
        <Box
          key={key}
          sx={{ display: "flex", alignItems: "center", gap: 1.25 }}
        >
          <Box
            component="dt"
            sx={{
              flexShrink: 0,
              px: 1,
              py: 0.25,
              border: `1px solid ${rc("border")}`,
              borderRadius: REPAIR_RADIUS.sm,
              bgcolor: rc("card"),
              fontFamily: REPAIR_FONTS.sans,
              fontSize: "0.8125rem",
              color: rc("primary"),
              whiteSpace: "nowrap",
            }}
          >
            {key}
          </Box>
          <Box component="dd" sx={{ m: 0, fontSize: "0.875rem" }}>
            {action}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
