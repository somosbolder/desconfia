import { Box, Typography } from "@mui/material";
import {
  formatCount,
  formatDay,
  formatRate,
  phaseLabel,
} from "@/lib/dashboard/format";
import {
  CHALLENGE_NAMES,
  CHALLENGE_ORDER,
  INDICATOR_HELP,
} from "@/lib/dashboard/indicators";
import type {
  AttemptBucket,
  BenchmarkChallenge,
  BenchmarkSide,
  DashboardBenchmark,
} from "@/lib/dashboard/types";

interface RetryComparisonProps {
  benchmark: DashboardBenchmark;
}

const BUCKET_LABELS: Record<AttemptBucket, string> = {
  "1": "1 tentativa",
  "2": "2 tentativas",
  "3": "3 tentativas",
  "4+": "4 ou mais",
};

/** Darker for fewer attempts, so the first try reads first. */
const BUCKET_OPACITY: Record<AttemptBucket, number> = {
  "1": 1,
  "2": 0.7,
  "3": 0.45,
  "4+": 0.25,
};

function sortChallenges(
  challenges: BenchmarkChallenge[],
): BenchmarkChallenge[] {
  return [...challenges].sort(
    (a, b) =>
      a.phase.localeCompare(b.phase) ||
      CHALLENGE_ORDER.indexOf(a.id) - CHALLENGE_ORDER.indexOf(b.id),
  );
}

/** The filters both sides share, and the one only the institution has. */
function FilterLines({ benchmark }: RetryComparisonProps) {
  const { filters, institution, overall } = benchmark;
  const group = filters.group ? `grupo ${filters.group}` : "todos os grupos";
  const phase = filters.phase ? phaseLabel(filters.phase) : "todas as fases";
  const overallPlayers =
    overall.players === null
      ? "amostra insuficiente"
      : `${formatCount(overall.players)} pessoas`;
  const lines = [
    `Período de ${formatDay(filters.from)} a ${formatDay(filters.to)}, ${phase}, igual para os dois lados.`,
    `Sua instituição: ${formatCount(institution.players)} pessoas, ${group}.`,
    `Geral: ${overallPlayers}, sem filtro de grupo.`,
  ];
  return (
    <Box
      component="ul"
      aria-label="Filtros da comparação"
      sx={{ m: 0, mb: 3, pl: 2.5 }}
    >
      {lines.map((line) => (
        <Typography
          key={line}
          component="li"
          variant="body2"
          sx={{ color: "text.secondary" }}
        >
          {line}
        </Typography>
      ))}
    </Box>
  );
}

function Distribution({ side, label }: { side: BenchmarkSide; label: string }) {
  return (
    <>
      <Box
        role="img"
        aria-label={`Distribuição de tentativas, ${label}`}
        sx={{
          display: "flex",
          height: 12,
          borderRadius: 6,
          overflow: "hidden",
          backgroundColor: "action.hover",
          my: 1,
        }}
      >
        {side.distribution.map((bucket) => (
          <Box
            key={bucket.attempts}
            sx={{
              width: `${(bucket.rate ?? 0) * 100}%`,
              backgroundColor: "primary.main",
              opacity: BUCKET_OPACITY[bucket.attempts],
            }}
          />
        ))}
      </Box>
      <Box
        component="ul"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          columnGap: 2,
          m: 0,
          p: 0,
          listStyle: "none",
        }}
      >
        {side.distribution.map((bucket) => (
          <Typography
            key={bucket.attempts}
            component="li"
            variant="caption"
            sx={{ color: "text.secondary" }}
          >
            <Box
              component="span"
              aria-hidden
              sx={{
                display: "inline-block",
                width: 8,
                height: 8,
                mr: 0.5,
                borderRadius: "50%",
                backgroundColor: "primary.main",
                opacity: BUCKET_OPACITY[bucket.attempts],
              }}
            />
            {BUCKET_LABELS[bucket.attempts]}: {formatRate(bucket.rate)},{" "}
            {formatCount(bucket.players)} pessoas
          </Typography>
        ))}
      </Box>
    </>
  );
}

function SideRow({
  label,
  side,
  hiddenText,
}: {
  label: string;
  side: BenchmarkSide;
  hiddenText: string;
}) {
  return (
    <Box component="section" aria-label={label} sx={{ mt: 2 }}>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {label}
      </Typography>
      {side.insufficient ? (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {hiddenText}
        </Typography>
      ) : (
        <>
          <Typography variant="body2">
            Acertaram de primeira: {formatRate(side.firstTryRate)}. Com retry:{" "}
            {formatRate(side.retryRate)}, {formatCount(side.playersWithRetry)}{" "}
            de {formatCount(side.started)} pessoas que começaram.
          </Typography>
          <Distribution side={side} label={label} />
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Distribuição de {formatCount(side.attempted)} pessoas que tentaram.
          </Typography>
        </>
      )}
    </Box>
  );
}

/**
 * Attempts per challenge of the institution next to those of every player
 * (#388). No ranking and no "above or below average": the two sides sit
 * side by side, each with the number of people behind it.
 */
export function RetryComparison({ benchmark }: RetryComparisonProps) {
  const showPhase = new Set(benchmark.challenges.map((c) => c.phase)).size > 1;
  return (
    <Box>
      <FilterLines benchmark={benchmark} />
      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
        }}
      >
        {sortChallenges(benchmark.challenges).map((challenge) => {
          const name = CHALLENGE_NAMES[challenge.id] ?? challenge.id;
          const title = showPhase
            ? `${name}, ${phaseLabel(challenge.phase)}`
            : name;
          return (
            <Box
              key={`${challenge.phase}:${challenge.id}`}
              component="article"
              aria-label={title}
              sx={{
                p: 2,
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
              }}
            >
              <Typography
                variant="subtitle1"
                component="h3"
                sx={{ fontWeight: 700 }}
              >
                {title}
              </Typography>
              <SideRow
                label="Sua instituição"
                side={challenge.institution}
                hiddenText={`Menos de ${benchmark.minimum} pessoas da sua instituição começaram. Os números ficam ocultos.`}
              />
              <SideRow
                label="Todas as pessoas"
                side={challenge.overall}
                hiddenText={`Ainda não há pessoas suficientes fora da sua instituição para comparar. O geral aparece a partir de ${benchmark.minimum}.`}
              />
              {challenge.step === "verification" ? (
                <Typography
                  variant="caption"
                  component="p"
                  sx={{ mt: 2, color: "text.secondary" }}
                >
                  {INDICATOR_HELP.benchmarkVerification}
                </Typography>
              ) : null}
            </Box>
          );
        })}
      </Box>
      <Box sx={{ mt: 2 }}>
        {[
          INDICATOR_HELP.benchmarkAttempts,
          INDICATOR_HELP.benchmarkRetry,
          INDICATOR_HELP.benchmarkOverall,
        ].map((text) => (
          <Typography
            key={text}
            variant="caption"
            component="p"
            sx={{ color: "text.secondary" }}
          >
            {text}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
