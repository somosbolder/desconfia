import { Grid } from "@mui/material";
import { formatCount, formatDecimal, phaseLabel } from "@/lib/dashboard/format";
import { INDICATOR_HELP } from "@/lib/dashboard/indicators";
import type { TokenMetrics } from "@/lib/dashboard/types";
import { KPICard } from "./KPICard";
import { RateCard } from "./RateCard";

/** An average, or why it is missing: the back hides a small sample. */
function people(count: number, average: number | null): string {
  return average === null
    ? "Menos de 10 pessoas neste recorte"
    : `${formatCount(count)} pessoas`;
}

/** AI tokens collected and spent in each phase (#462). */
export function TokenCards({ tokens }: { tokens: TokenMetrics[] }) {
  return (
    <Grid container spacing={3}>
      {tokens.map((item) => {
        const phase = phaseLabel(item.phase);
        return [
          <Grid key={`${item.phase}:collected`} size={{ xs: 12, sm: 6, lg: 4 }}>
            <KPICard
              title={`Tokens coletados na ${phase}`}
              value={formatDecimal(item.avgCollected)}
              subtitle={people(item.collectors, item.avgCollected)}
              description={INDICATOR_HELP.tokensCollected}
            />
          </Grid>,
          <Grid key={`${item.phase}:spent`} size={{ xs: 12, sm: 6, lg: 4 }}>
            <KPICard
              title={`Tokens gastos na ${phase}`}
              value={formatDecimal(item.avgSpent)}
              subtitle={people(item.spenders, item.avgSpent)}
              description={INDICATOR_HELP.tokensSpent}
            />
          </Grid>,
          <Grid key={`${item.phase}:full`} size={{ xs: 12, sm: 6, lg: 4 }}>
            <RateCard
              title={`Custo inteiro pago na ${phase}`}
              rate={item.fullCostRate}
              numerator={item.fullCost}
              denominator={item.spenders}
              insufficient={item.fullCostRate === null}
              description={INDICATOR_HELP.tokensFullCost}
            />
          </Grid>,
        ];
      })}
    </Grid>
  );
}
