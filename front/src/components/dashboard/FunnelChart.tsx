import { Box, LinearProgress, Typography } from "@mui/material";

export interface FunnelStep {
  label: string;
  /** Fraction from 0 to 1 that sets the bar. */
  value: number;
  /** Absolute count for this step. */
  count?: number;
  /** This step's count over the previous step's. */
  stepConversion?: number;
  /** Fewer than 10 people started this step, so the back hid its count. */
  hidden?: boolean;
}

interface FunnelChartProps {
  steps: FunnelStep[];
  highlightIndex?: number;
}

function formatCount(value: number): string {
  return value.toLocaleString("pt-BR");
}

/** Ported from the Guardião. The highlight color comes from the DesconfIA theme. */
export function FunnelChart({
  steps,
  highlightIndex = steps.length - 1,
}: FunnelChartProps) {
  if (steps.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Sem dados de funil para o período selecionado.
      </Typography>
    );
  }

  return (
    <Box
      component="ol"
      sx={{ display: "flex", flexDirection: "column", gap: 2, m: 0, p: 0 }}
    >
      {steps.map((step, index) => {
        const isHighlight = index === highlightIndex;
        if (step.hidden) {
          return (
            <Box component="li" key={step.label} sx={{ listStyle: "none" }}>
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, color: "text.primary" }}
              >
                <StepNumber index={index} />
                {step.label}
              </Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Menos de 10 pessoas começaram. O número fica oculto.
              </Typography>
            </Box>
          );
        }
        return (
          <Box component="li" key={step.label} sx={{ listStyle: "none" }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                gap: 2,
                mb: 0.5,
              }}
            >
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, color: "text.primary" }}
              >
                <StepNumber index={index} />
                {step.label}
                {typeof step.count === "number" ? (
                  <Typography
                    component="span"
                    variant="caption"
                    sx={{ ml: 1, color: "text.secondary" }}
                  >
                    ({formatCount(step.count)})
                  </Typography>
                ) : null}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: "text.primary",
                  whiteSpace: "nowrap",
                }}
              >
                {`${Math.round(step.value * 100)}%`}
                {typeof step.stepConversion === "number" ? (
                  <Typography
                    component="span"
                    variant="caption"
                    sx={{ ml: 1, color: "text.secondary" }}
                  >
                    ({Math.round(step.stepConversion * 100)}% do anterior)
                  </Typography>
                ) : null}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={Math.min(step.value, 1) * 100}
              aria-label={step.label}
              sx={{
                height: 10,
                borderRadius: 6,
                backgroundColor: "action.hover",
                "& .MuiLinearProgress-bar": {
                  borderRadius: 6,
                  backgroundColor: isHighlight
                    ? "secondary.main"
                    : "primary.main",
                },
              }}
            />
          </Box>
        );
      })}
    </Box>
  );
}

function StepNumber({ index }: { index: number }) {
  return (
    <Typography
      component="span"
      variant="caption"
      sx={{ display: "inline-block", width: 24, color: "text.secondary" }}
    >
      {String(index + 1).padStart(2, "0")}
    </Typography>
  );
}
