"use client";

import { Box } from "@mui/material";

import type { AiChatContent } from "@/shared/aiChat/content";
import { RepairButton } from "@/ui/repairs/primitives";
import {
  labelXs,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "@/ui/repairs/repairTokens";

/** Screen before the conversation: who the player is and the mission. */
export function AiChatIntro({
  chat,
  onStart,
}: {
  chat: AiChatContent;
  onStart: () => void;
}) {
  const { intro, speakers } = chat;

  return (
    <Box sx={{ flexShrink: 0 }}>
      <Box component="p" sx={{ ...labelXs, m: 0 }}>
        {intro.label}
      </Box>
      <Box
        component="h2"
        sx={{
          mt: 1.5,
          mb: 0,
          fontFamily: REPAIR_FONTS.display,
          fontSize: { xs: "1.5rem", md: "2.25rem" },
          fontWeight: 700,
          lineHeight: 1.15,
        }}
      >
        {intro.title}
      </Box>

      <Box
        component="section"
        sx={{
          mt: 4,
          borderRadius: REPAIR_RADIUS.lg,
          border: `1px solid ${rc("border")}`,
          p: { xs: 2, md: 3 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
          <Box
            aria-hidden
            sx={{
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
              width: 48,
              height: 48,
              borderRadius: "50%",
              border: `1px solid ${rc("accent", 0.6)}`,
              bgcolor: rc("accent", 0.15),
              fontFamily: REPAIR_FONTS.display,
              fontWeight: 700,
              color: rc("accent"),
            }}
          >
            {speakers.player.charAt(0)}
          </Box>
          <Box>
            <Box
              component="p"
              sx={{
                m: 0,
                fontFamily: REPAIR_FONTS.display,
                fontWeight: 600,
                textTransform: "uppercase",
              }}
            >
              {speakers.player}
            </Box>
            <Box
              component="p"
              sx={{
                mt: 0.5,
                mb: 0,
                fontSize: "0.875rem",
                color: rc("mutedForeground"),
              }}
            >
              {intro.playerBio}
            </Box>
          </Box>
        </Box>

        <Box
          sx={{
            mt: 3,
            borderRadius: REPAIR_RADIUS.md,
            border: `1px solid ${rc("border")}`,
            bgcolor: rc("card"),
            p: 2,
          }}
        >
          <Box component="p" sx={{ ...labelXs, m: 0, color: rc("primary") }}>
            {intro.missionLabel}
          </Box>
          <Box component="p" sx={{ mt: 1, mb: 0, fontSize: "1.125rem" }}>
            {intro.mission}
          </Box>
          <Box
            component="p"
            sx={{
              mt: 1,
              mb: 0,
              fontSize: "0.875rem",
              color: rc("mutedForeground"),
            }}
          >
            {intro.missionDetail}
          </Box>
        </Box>

        <Box
          component="p"
          sx={{
            mt: 3,
            mb: 0,
            fontSize: "0.75rem",
            color: rc("mutedForeground"),
          }}
        >
          {intro.note}
        </Box>

        <Box sx={{ mt: 3 }}>
          <RepairButton onClick={onStart}>{intro.start}</RepairButton>
        </Box>
      </Box>
    </Box>
  );
}
