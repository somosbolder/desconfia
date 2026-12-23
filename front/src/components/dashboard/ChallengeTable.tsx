import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import {
  formatCount,
  formatDecimal,
  formatDuration,
  formatRate,
  phaseLabel,
} from "@/lib/dashboard/format";
import {
  CHALLENGE_NAMES,
  CHALLENGE_ORDER,
  INDICATOR_HELP,
} from "@/lib/dashboard/indicators";
import type { ChallengeMetrics } from "@/lib/dashboard/types";

interface ChallengeTableProps {
  challenges: ChallengeMetrics[];
}

const COLUMNS = [
  { label: "Iniciaram", help: INDICATOR_HELP.challengeStarted },
  { label: "Conclusão", help: INDICATOR_HELP.challengeCompletion },
  { label: "Retry", help: INDICATOR_HELP.challengeRetry },
  { label: "Total de retries", help: INDICATOR_HELP.challengeTotalRetries },
  { label: "Tentativas", help: INDICATOR_HELP.challengeAttempts },
  { label: "Acerto na 1ª", help: INDICATOR_HELP.challengeFirstTry },
  { label: "Tempo mediano", help: INDICATOR_HELP.challengeDuration },
] as const;

function sortByOrder(challenges: ChallengeMetrics[]): ChallengeMetrics[] {
  return [...challenges].sort(
    (a, b) =>
      a.phase.localeCompare(b.phase) ||
      CHALLENGE_ORDER.indexOf(a.id) - CHALLENGE_ORDER.indexOf(b.id),
  );
}

/**
 * Diagnosis per challenge: one row per competency, with the calculation of
 * each column listed under the table. With more than one phase, each row
 * also names its phase.
 */
export function ChallengeTable({ challenges }: ChallengeTableProps) {
  if (challenges.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Nenhum desafio iniciado no período selecionado.
      </Typography>
    );
  }

  const manyPhases = new Set(challenges.map((c) => c.phase)).size > 1;

  return (
    <Box>
      <TableContainer>
        <Table size="small" aria-label="Indicadores por desafio">
          <TableHead>
            <TableRow>
              <TableCell>Desafio</TableCell>
              {COLUMNS.map((column) => (
                <TableCell key={column.label} align="right">
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {sortByOrder(challenges).map((challenge) => (
              <TableRow key={`${challenge.phase}:${challenge.id}`}>
                <TableCell component="th" scope="row">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {CHALLENGE_NAMES[challenge.id] ?? challenge.id}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    {manyPhases
                      ? `${phaseLabel(challenge.phase)}, ${challenge.id}`
                      : challenge.id}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  {formatCount(challenge.started)}
                </TableCell>
                {challenge.insufficient ? (
                  <TableCell
                    colSpan={COLUMNS.length - 1}
                    sx={{ color: "text.secondary" }}
                  >
                    Menos de 10 pessoas começaram. Os números ficam ocultos.
                  </TableCell>
                ) : (
                  <ChallengeCells challenge={challenge} />
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Box component="dl" sx={{ mt: 2, mb: 0 }}>
        {COLUMNS.map((column) => (
          <Typography
            key={column.label}
            variant="caption"
            component="div"
            sx={{ color: "text.secondary" }}
          >
            <Box component="dt" sx={{ display: "inline", fontWeight: 700 }}>
              {column.label}.
            </Box>{" "}
            <Box component="dd" sx={{ display: "inline", m: 0 }}>
              {column.help}
            </Box>
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

/** The numbers of a challenge with enough players to show them. */
function ChallengeCells({ challenge }: { challenge: ChallengeMetrics }) {
  return (
    <>
      <TableCell align="right">
        {formatRate(challenge.completionRate)}
      </TableCell>
      <TableCell align="right">
        {formatRate(challenge.retryRate)}
        <Typography
          variant="caption"
          component="span"
          sx={{ display: "block", color: "text.secondary" }}
        >
          {formatCount(challenge.playersWithRetry)} pessoas
        </Typography>
      </TableCell>
      <TableCell align="right">{formatCount(challenge.totalRetries)}</TableCell>
      <TableCell align="right">
        {formatDecimal(challenge.avgAttempts)}
        <Typography
          variant="caption"
          component="span"
          sx={{ display: "block", color: "text.secondary" }}
        >
          mediana {formatDecimal(challenge.medianAttempts)}
        </Typography>
      </TableCell>
      <TableCell align="right">{formatRate(challenge.firstTryRate)}</TableCell>
      <TableCell align="right">
        {formatDuration(challenge.medianDurationMs)}
      </TableCell>
    </>
  );
}
