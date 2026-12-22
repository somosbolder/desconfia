import { Grid } from "@mui/material";
import {
  formatDecimal,
  formatDuration,
  NO_DATA,
  phaseLabel,
} from "@/lib/dashboard/format";
import { INDICATOR_HELP } from "@/lib/dashboard/indicators";
import type { BossMetrics } from "@/lib/dashboard/types";
import { KPICard } from "./KPICard";
import { RateCard } from "./RateCard";

const HIDDEN = "Menos de 10 pessoas neste recorte";

/** The boss fight of each phase that has one (#462). */
export function BossCards({ bosses }: { bosses: BossMetrics[] }) {
  return (
    <Grid container spacing={3}>
      {bosses.map((boss) => {
        const phase = phaseLabel(boss.phase);
        const subtitle = boss.insufficient ? HIDDEN : undefined;
        return [
          <Grid key={`${boss.phase}:rate`} size={{ xs: 12, sm: 6, lg: 4 }}>
            <RateCard
              title={`Vitória contra o chefe da ${phase}`}
              rate={boss.completionRate}
              numerator={boss.completed}
              denominator={boss.started}
              insufficient={boss.insufficient}
              description={INDICATOR_HELP.bossCompletion}
            />
          </Grid>,
          <Grid key={`${boss.phase}:attempts`} size={{ xs: 12, sm: 6, lg: 4 }}>
            <KPICard
              title={`Lutas por pessoa na ${phase}`}
              value={
                boss.insufficient ? NO_DATA : formatDecimal(boss.medianAttempts)
              }
              subtitle={subtitle}
              description={INDICATOR_HELP.bossAttempts}
            />
          </Grid>,
          <Grid key={`${boss.phase}:time`} size={{ xs: 12, sm: 6, lg: 4 }}>
            <KPICard
              title={`Tempo da luta vencida na ${phase}`}
              value={formatDuration(boss.medianDurationMs)}
              subtitle={subtitle}
              description={INDICATOR_HELP.bossDuration}
            />
          </Grid>,
        ];
      })}
    </Grid>
  );
}
