import { Box, Chip, type ChipProps, Paper, Typography } from "@mui/material";
import { phaseLabel } from "@/lib/dashboard/format";
import { CHALLENGE_NAMES } from "@/lib/dashboard/indicators";
import type {
  RecommendationLevel,
  TrainingRecommendation,
} from "@/lib/dashboard/types";

const LEVELS: Record<
  RecommendationLevel,
  { label: string; color: ChipProps["color"] }
> = {
  priority: { label: "Prioridade", color: "error" },
  reinforce: { label: "Reforço", color: "warning" },
  consolidated: { label: "Consolidado", color: "success" },
  monitor: { label: "Acompanhar", color: "info" },
  insufficient: { label: "Dados insuficientes", color: "default" },
};

interface RecommendationListProps {
  recommendations: TrainingRecommendation[];
}

/**
 * Training recommendations per competence (#278), in the order the back
 * sends them, which is the funnel order and never a ranking. Each card
 * shows the indicator that triggered it. The text comes from the back.
 */
export function RecommendationList({
  recommendations,
}: RecommendationListProps) {
  if (recommendations.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Nenhuma recomendação para o período selecionado.
      </Typography>
    );
  }

  const manyPhases =
    new Set(recommendations.map((item) => item.phase)).size > 1;

  return (
    <Box component="ul" sx={{ display: "grid", gap: 2, p: 0, m: 0 }}>
      {recommendations.map((item) => {
        const level = LEVELS[item.level];
        const name = CHALLENGE_NAMES[item.challengeId] ?? item.challengeId;
        const title = manyPhases ? `${name}, ${phaseLabel(item.phase)}` : name;
        return (
          <Paper
            key={`${item.phase}:${item.challengeId}`}
            component="li"
            variant="outlined"
            aria-label={title}
            sx={{ listStyle: "none", p: 2 }}
          >
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 1,
                mb: 1,
              }}
            >
              <Typography variant="subtitle2" component="h3">
                {title}
              </Typography>
              <Chip size="small" label={level.label} color={level.color} />
            </Box>
            {item.level === "insufficient" ? (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {item.action}
              </Typography>
            ) : (
              <>
                <Typography variant="body2">{item.action}</Typography>
                <Typography
                  variant="caption"
                  component="p"
                  sx={{ mt: 1, color: "text.secondary" }}
                >
                  Indicador: {item.reason}
                </Typography>
              </>
            )}
          </Paper>
        );
      })}
    </Box>
  );
}
