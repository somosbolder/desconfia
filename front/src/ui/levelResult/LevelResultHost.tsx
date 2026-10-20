"use client";

import { Box } from "@mui/material";
import { useCallback } from "react";

import { EventBus } from "@/shared/events/event-bus";
import type { LevelResult, RubricResult } from "@/shared/events/game-events";
import { RepairButton } from "@/ui/repairs/primitives";
import { takeKey, useRepairKeys } from "@/ui/repairs/RepairKeys";
import { RepairModal } from "@/ui/repairs/RepairModal";
import { REPAIR_FONTS, rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

const TITLE = "Pontuação Final";
const STAR_SRC = "/assets/misc/gold_star.png";

/**
 * The result of the level, once Maria says goodbye: the stars and the
 * rubric in points per dimension. It has no close button and ignores ESC.
 * Its button hands the way back to the office to the game.
 */
export function LevelResultHost() {
  const result = useGameUIStore((s) => s.levelResult);
  const closeLevelResult = useGameUIStore((s) => s.closeLevelResult);

  const confirm = useCallback(() => {
    closeLevelResult();
    EventBus.emit("level-result:confirm", undefined);
  }, [closeLevelResult]);

  if (!result) return null;

  return (
    <RepairModal label={TITLE} fitContent>
      <ResultPanel result={result} onConfirm={confirm} />
    </RepairModal>
  );
}

function ResultPanel({
  result,
  onConfirm,
}: {
  result: LevelResult;
  onConfirm: () => void;
}) {
  // Only ENTER: SPACE and E advance Maria's farewell, and one press too many
  // would skip the result.
  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    takeKey(e);
    if (!e.repeat) onConfirm();
    return true;
  });

  const points = result.rubrics.reduce((sum, rubric) => sum + rubric.points, 0);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 3,
        overflowY: "auto",
        pb: 0.5,
      }}
    >
      <Box
        component="h2"
        sx={{
          m: 0,
          textAlign: "center",
          fontFamily: REPAIR_FONTS.display,
          fontSize: "1.75rem",
          fontWeight: 700,
        }}
      >
        {TITLE}
      </Box>

      <Box
        data-testid="total-points"
        sx={{
          textAlign: "center",
          fontFamily: REPAIR_FONTS.display,
          fontSize: "4rem",
          fontWeight: 700,
          color: rc("primary"),
          lineHeight: 1,
        }}
      >
        {points}
      </Box>

      <Stars
        earned={Math.floor(result.stars)}
        total={Math.floor(result.maxStars)}
      />

      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: "none",
          display: "flex",
          flexDirection: "column",
          gap: 2.5,
        }}
      >
        {result.rubrics.map((rubric) => (
          <RubricBar key={rubric.name} rubric={rubric} />
        ))}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "center" }}>
        <RepairButton onClick={onConfirm}>
          Retornar para o escritório
        </RepairButton>
      </Box>
    </Box>
  );
}

/** Whole stars only: a star with quarters missing shows dimmed. */
function Stars({ earned, total }: { earned: number; total: number }) {
  return (
    <Box
      role="img"
      aria-label={`${earned} de ${total} estrelas`}
      sx={{ display: "flex", justifyContent: "center", gap: 1.5 }}
    >
      {Array.from({ length: total }, (_, i) => i).map((i) => (
        <Box
          key={`star-${i}`}
          component="img"
          src={STAR_SRC}
          alt=""
          data-earned={i < earned}
          sx={{
            width: 56,
            height: "auto",
            ...(i >= earned && { filter: "grayscale(1)", opacity: 0.25 }),
          }}
        />
      ))}
    </Box>
  );
}

function RubricBar({ rubric }: { rubric: RubricResult }) {
  const { name, points, maxPoints } = rubric;
  const fill = maxPoints > 0 ? points / maxPoints : 0;

  return (
    <Box
      component="li"
      sx={{ display: "flex", flexDirection: "column", gap: 1 }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 2,
          fontSize: "1.125rem",
        }}
      >
        <Box component="span" sx={{ color: rc("mutedForeground") }}>
          {name}
        </Box>
        <Box component="span" sx={{ fontFamily: REPAIR_FONTS.mono }}>
          {`${points}/${maxPoints}`}
        </Box>
      </Box>
      <Box
        aria-hidden
        sx={{
          height: 10,
          overflow: "hidden",
          borderRadius: 999,
          bgcolor: rc("muted"),
        }}
      >
        <Box
          sx={{
            width: `${fill * 100}%`,
            height: "100%",
            borderRadius: "inherit",
            bgcolor: rc("primary"),
          }}
        />
      </Box>
    </Box>
  );
}
