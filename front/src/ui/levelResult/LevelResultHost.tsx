"use client";

import { Box } from "@mui/material";
import { useCallback } from "react";

import { EventBus } from "@/shared/events/event-bus";
import type { LevelResult, RubricResult } from "@/shared/events/game-events";
import { RepairButton } from "@/ui/repairs/primitives";
import { takeKey, useJustOpened, useRepairKeys } from "@/ui/repairs/RepairKeys";
import { RepairModal } from "@/ui/repairs/RepairModal";
import { REPAIR_FONTS, rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

const TITLE = "Fase concluída";
const STAR_SRC = "/assets/misc/gold_star.png";
const STAR_WIDTH = 56;
// The rubrics sit centered under the stars, narrower than the panel, but
// wide enough for the longest description and its errors on one line.
const RUBRICS_WIDTH = 840;
// Same as ScoreManager: each error costs a quarter, worth 5 of the 100 points.
const POINTS_PER_ERROR = 5;

/**
 * The result of the level, once Maria says goodbye: that the level is over,
 * the stars, and per rubric dimension what it assessed and what its errors
 * cost. It has no close button and ignores ESC. Its button hands the way
 * back to the office to the game.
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
  // would skip the result. ENTER advances it too, so it waits a moment.
  const justOpened = useJustOpened();
  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    takeKey(e);
    if (!e.repeat && !justOpened.current) onConfirm();
    return true;
  });

  const points = result.rubrics.reduce((sum, rubric) => sum + rubric.points, 0);
  const maxPoints = result.rubrics.reduce(
    (sum, rubric) => sum + rubric.maxPoints,
    0,
  );

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2.5,
        // Scrolls only when the canvas is too short for the panel.
        overflowY: "auto",
        pb: 0.5,
      }}
    >
      <Box sx={{ textAlign: "center" }}>
        <Box
          component="h2"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1.75rem",
            fontWeight: 700,
          }}
        >
          {TITLE}
        </Box>
        <Box
          component="p"
          sx={{
            m: 0,
            mt: 1,
            fontSize: "1.125rem",
            color: rc("mutedForeground"),
          }}
        >
          Você consertou todos os terminais.
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "center",
          gap: 1.5,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "1.5rem",
          color: rc("mutedForeground"),
        }}
      >
        <Box
          component="span"
          data-testid="total-points"
          sx={{
            fontSize: "4rem",
            fontWeight: 700,
            color: rc("primary"),
            lineHeight: 1,
          }}
        >
          {points}
        </Box>
        <span>{`/ ${maxPoints}`}</span>
      </Box>

      <Stars earned={result.stars} total={Math.floor(result.maxStars)} />

      <Box
        component="ul"
        sx={{
          alignSelf: "center",
          width: "100%",
          maxWidth: RUBRICS_WIDTH,
          m: 0,
          p: 0,
          listStyle: "none",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        {result.rubrics.map((rubric) => (
          <RubricBar key={rubric.name} rubric={rubric} />
        ))}
      </Box>

      <Box
        component="p"
        sx={{ m: 0, textAlign: "center", color: rc("mutedForeground") }}
      >
        {`Cada erro desconta ${POINTS_PER_ERROR} pontos. Cada desafio e cada terminal concluídos valem pelo menos ${POINTS_PER_ERROR}.`}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "center" }}>
        <RepairButton onClick={onConfirm}>
          Retornar para o escritório
        </RepairButton>
      </Box>
    </Box>
  );
}

/**
 * Stars in quarters: a star with quarters missing fills only in part, so a
 * single error does not dim a whole star.
 */
function Stars({ earned, total }: { earned: number; total: number }) {
  return (
    <Box
      role="img"
      aria-label={`${earned.toLocaleString("pt-BR")} de ${total} estrelas`}
      sx={{ display: "flex", justifyContent: "center", gap: 1.5 }}
    >
      {Array.from({ length: total }, (_, i) => i).map((i) => {
        const fill = Math.min(1, Math.max(0, earned - i));
        return (
          <Box
            key={`star-${i}`}
            data-fill={fill}
            sx={{ position: "relative", width: STAR_WIDTH, lineHeight: 0 }}
          >
            <Box
              component="img"
              src={STAR_SRC}
              alt=""
              sx={{
                width: STAR_WIDTH,
                height: "auto",
                filter: "grayscale(1)",
                opacity: 0.25,
              }}
            />
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                width: `${fill * 100}%`,
                overflow: "hidden",
              }}
            >
              <Box
                component="img"
                src={STAR_SRC}
                alt=""
                sx={{ width: STAR_WIDTH, maxWidth: "none", height: "auto" }}
              />
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * The errors and the points they took off. A part done keeps at least one
 * quarter, so the points can be fewer than 5 per error.
 */
function errorsLabel({ errors, points, maxPoints }: RubricResult): string {
  if (errors === 0) return "sem erros";
  const noun = errors === 1 ? "erro" : "erros";
  return `${errors} ${noun} · −${maxPoints - points} pontos`;
}

function RubricBar({ rubric }: { rubric: RubricResult }) {
  const { name, description, points, maxPoints, errors } = rubric;
  const fill = maxPoints > 0 ? points / maxPoints : 0;

  return (
    <Box
      component="li"
      sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}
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
        <Box component="span" sx={{ fontWeight: 700 }}>
          {name}
        </Box>
        <Box component="span" sx={{ fontFamily: REPAIR_FONTS.mono }}>
          {`${points}/${maxPoints}`}
        </Box>
      </Box>
      {/* The errors share the description's line, so a 1080p screen fits
          the four rubrics without a scrollbar. */}
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          flexWrap: "wrap",
          columnGap: 2,
        }}
      >
        <Box component="span" sx={{ color: rc("mutedForeground") }}>
          {description}
        </Box>
        <Box
          component="span"
          sx={{
            fontFamily: REPAIR_FONTS.mono,
            fontSize: "0.875rem",
            color: errors === 0 ? rc("success") : rc("warning"),
          }}
        >
          {errorsLabel(rubric)}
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
