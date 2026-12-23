"use client";

import { Box, Button, Grid, Skeleton, Typography } from "@mui/material";
import { type ReactNode, useEffect, useState } from "react";
import { BossCards } from "@/components/dashboard/BossCards";
import { ChallengeTable } from "@/components/dashboard/ChallengeTable";
import { DashboardState } from "@/components/dashboard/DashboardState";
import { FilterBar } from "@/components/dashboard/FilterBar";
import {
  FunnelChart,
  type FunnelStep,
} from "@/components/dashboard/FunnelChart";
import { GroupSelect } from "@/components/dashboard/GroupSelect";
import { KPICard } from "@/components/dashboard/KPICard";
import { RateCard } from "@/components/dashboard/RateCard";
import { RecommendationList } from "@/components/dashboard/RecommendationList";
import { RetryComparison } from "@/components/dashboard/RetryComparison";
import { Section } from "@/components/dashboard/Section";
import { TokenCards } from "@/components/dashboard/TokenCards";
import {
  fetchDashboardBenchmark,
  fetchDashboardMetrics,
} from "@/lib/dashboard/api";
import {
  formatCount,
  formatDateTime,
  formatDuration,
  phaseLabel,
} from "@/lib/dashboard/format";
import { INDICATOR_HELP } from "@/lib/dashboard/indicators";
import type {
  DashboardBenchmark,
  DashboardMetrics,
  DateRange,
  FunnelStepMetrics,
  GroupOption,
} from "@/lib/dashboard/types";
import { useAsyncData } from "@/lib/dashboard/useAsyncData";
import {
  dateRangeToQuery,
  isDateRangeValid,
  useFilterBarProps,
} from "@/lib/dashboard/useFilterBarProps";

/** Bars relative to whoever started the phase, plus step-over-step conversion. */
function toFunnelSteps(funnel: FunnelStepMetrics[]): FunnelStep[] {
  const base = funnel[0]?.players ?? 0;
  return funnel.map((step, index) => {
    const { players } = step;
    // The back hides a step that fewer than 10 started.
    if (players === null) {
      return { label: step.label, value: 0, hidden: true };
    }
    const previous = index > 0 ? (funnel[index - 1].players ?? 0) : 0;
    return {
      label: step.label,
      value: base > 0 ? players / base : 0,
      count: players,
      stepConversion: previous > 0 ? players / previous : undefined,
    };
  });
}

/** No player and no session in the scope. */
function isEmpty(metrics: DashboardMetrics): boolean {
  return metrics.sample.players === 0 && metrics.sample.sessions === 0;
}

/**
 * Keeps the group options across requests. An answer for the whole
 * institution replaces the list. An answer for one group only refreshes
 * the groups it lists, so the other options stay in the select.
 */
function useGroupOptions(metrics: DashboardMetrics | null): GroupOption[] {
  const [options, setOptions] = useState<GroupOption[]>([]);

  useEffect(() => {
    if (!metrics) return;
    if (metrics.filters.group === null) {
      setOptions(metrics.groups);
      return;
    }
    setOptions((current) => {
      const bySlug = new Map(current.map((group) => [group.groupSlug, group]));
      for (const group of metrics.groups) bySlug.set(group.groupSlug, group);
      return [...bySlug.values()];
    });
  }, [metrics]);

  return options;
}

const SKELETON = (
  <Grid container spacing={3} aria-label="Carregando indicadores">
    {["a", "b", "c", "d"].map((key) => (
      <Grid key={key} size={{ xs: 12, sm: 6, lg: 3 }}>
        <Skeleton variant="rounded" height={160} />
      </Grid>
    ))}
    <Grid size={{ xs: 12 }}>
      <Skeleton variant="rounded" height={240} />
    </Grid>
  </Grid>
);

function Indicators({ metrics }: { metrics: DashboardMetrics }) {
  const { summary, funnels = [], bosses = [], tokens = [] } = metrics;

  return (
    <>
      <Section title="Participação">
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KPICard
              title="Jogadores únicos"
              value={formatCount(summary.uniquePlayers)}
              description={INDICATOR_HELP.uniquePlayers}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KPICard
              title="Sessões iniciadas"
              value={formatCount(summary.sessions)}
              description={INDICATOR_HELP.sessions}
            />
          </Grid>
          {metrics.phases.map((phase) => (
            <Grid key={phase.phase} size={{ xs: 12, sm: 6, lg: 3 }}>
              <RateCard
                title={`Conclusão da ${phaseLabel(phase.phase)}`}
                rate={phase.completionRate}
                numerator={phase.completed}
                denominator={phase.started}
                insufficient={phase.insufficient}
                description={INDICATOR_HELP.phaseCompletion}
              />
            </Grid>
          ))}
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <RateCard
              title="Jogadores com retry"
              rate={summary.playersWithRetryRate}
              numerator={summary.playersWithRetry}
              description={INDICATOR_HELP.playersWithRetry}
            />
          </Grid>
          {metrics.phases.map((phase) => (
            <Grid key={phase.phase} size={{ xs: 12, sm: 6, lg: 3 }}>
              <KPICard
                title={`Tempo mediano da ${phaseLabel(phase.phase)}`}
                value={formatDuration(phase.medianDurationMs)}
                description={INDICATOR_HELP.phaseDuration}
              />
            </Grid>
          ))}
        </Grid>
      </Section>

      <Section
        title="Diagnóstico por desafio"
        description="Cada desafio mede uma competência de uso crítico de IA. Os números são agregados e não identificam ninguém."
      >
        <ChallengeTable challenges={metrics.challenges} />
      </Section>

      {funnels.length > 0 ? (
        <Section title="Funil" description={INDICATOR_HELP.funnel}>
          <Box sx={{ display: "grid", gap: 4 }}>
            {funnels.map(({ phase, steps }) => (
              <Box
                key={phase}
                component="section"
                aria-label={`Funil da ${phaseLabel(phase)}`}
              >
                {funnels.length > 1 ? (
                  <Typography variant="subtitle1" component="h3" sx={{ mb: 2 }}>
                    {phaseLabel(phase)}
                  </Typography>
                ) : null}
                <FunnelChart steps={toFunnelSteps(steps)} />
              </Box>
            ))}
          </Box>
        </Section>
      ) : null}

      {bosses.length > 0 ? (
        <Section title="Luta contra o chefe" description={INDICATOR_HELP.boss}>
          <BossCards bosses={bosses} />
        </Section>
      ) : null}

      {tokens.length > 0 ? (
        <Section title="Tokens de IA" description={INDICATOR_HELP.tokens}>
          <TokenCards tokens={tokens} />
        </Section>
      ) : null}

      <Section
        title="Recomendações de capacitação"
        description={INDICATOR_HELP.recommendations}
      >
        <RecommendationList recommendations={metrics.recommendations} />
      </Section>
    </>
  );
}

function SampleLine({ metrics }: { metrics: DashboardMetrics }) {
  const parts = [`Calculado em ${formatDateTime(metrics.generatedAt)}.`];
  if (metrics.lastEventAt) {
    parts.push(`Último evento em ${formatDateTime(metrics.lastEventAt)}.`);
  }
  // A small sample hides even its own size.
  if (!metrics.sample.insufficient) {
    parts.unshift(
      `Amostra de ${formatCount(metrics.sample.players)} jogadores e ${formatCount(metrics.sample.sessions)} sessões.`,
    );
  }
  return (
    <Typography variant="body2" sx={{ mb: 3, color: "text.secondary" }}>
      {parts.join(" ")}
    </Typography>
  );
}

/**
 * The retry comparison of #388, with its own request and states, so a slow
 * or failed comparison never hides the indicators above it.
 */
function BenchmarkSection({
  data,
  loading,
  error,
  onRetry,
}: {
  data: DashboardBenchmark | null;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  let content: ReactNode;
  if (loading) {
    content = (
      <Skeleton
        variant="rounded"
        height={240}
        aria-label="Carregando a comparação"
      />
    );
  } else if (error) {
    content = (
      <Box role="status">
        <Typography variant="body2" sx={{ mb: 1, color: "text.secondary" }}>
          Não foi possível carregar a comparação.
        </Typography>
        <Button variant="outlined" onClick={onRetry}>
          Carregar a comparação de novo
        </Button>
      </Box>
    );
  } else if (!data) {
    content = null;
  } else if (data.institution.players === 0) {
    content = (
      <Typography
        role="status"
        variant="body2"
        sx={{ color: "text.secondary" }}
      >
        Nenhuma pessoa da sua instituição jogou neste recorte, então não há o
        que comparar.
      </Typography>
    );
  } else {
    content = <RetryComparison benchmark={data} />;
  }

  return (
    <Section
      title="Tentativas: sua instituição e o geral"
      description={INDICATOR_HELP.benchmark}
    >
      {content}
    </Section>
  );
}

/**
 * Summary of the institutional dashboard. Every number comes from
 * `GET /dashboard/metrics` and `GET /dashboard/benchmark` on the back,
 * through the BFF. No card reads PostHog. The period and group filters
 * re-run both requests.
 */
export default function InstitutionDashboardPage() {
  const [dateRange, setDateRange] = useState<DateRange>({ type: "30d" });
  const [group, setGroup] = useState("");
  const filterBarProps = useFilterBarProps(dateRange, setDateRange);
  const valid = isDateRangeValid(dateRange);
  const { from, to } = valid
    ? dateRangeToQuery(dateRange)
    : { from: "", to: "" };

  const { data, loading, error, retry } = useAsyncData(
    () => fetchDashboardMetrics({ from, to, group }),
    [from, to, group],
    valid,
  );
  const groupOptions = useGroupOptions(data);
  const benchmark = useAsyncData(
    () => fetchDashboardBenchmark({ from, to, group }),
    [from, to, group],
    valid,
  );

  return (
    <Box sx={{ maxWidth: 1200 }}>
      <Typography
        variant="overline"
        component="p"
        sx={{ color: "secondary.light" }}
      >
        Painel da instituição
      </Typography>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        Resumo
      </Typography>
      <Typography sx={{ mb: 4, color: "text.secondary" }}>
        Indicadores das partidas jogadas pelos links de convite da sua
        instituição, agregados por grupo e período.
      </Typography>

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: 2,
          mb: 2,
        }}
      >
        <FilterBar {...filterBarProps} />
        <GroupSelect value={group} onChange={setGroup} options={groupOptions} />
      </Box>

      {data && !loading && !error ? <SampleLine metrics={data} /> : null}

      <DashboardState
        loading={loading}
        error={error}
        onRetry={retry}
        skeleton={SKELETON}
        empty={data ? isEmpty(data) : false}
        insufficient={data?.sample.insufficient ?? false}
        minimum={data?.sample.minimum}
      >
        {data ? <Indicators metrics={data} /> : null}
      </DashboardState>

      <BenchmarkSection
        data={benchmark.data}
        loading={benchmark.loading}
        error={benchmark.error}
        onRetry={benchmark.retry}
      />
    </Box>
  );
}
