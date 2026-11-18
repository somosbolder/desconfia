import { Box, Button, CircularProgress, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { DashboardRequestError } from "@/lib/dashboard/api";

interface DashboardStateProps {
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  /** Content-shaped placeholder shown instead of the spinner while loading. */
  skeleton?: ReactNode;
  /** The data loaded but has no activity for the filters. */
  empty?: boolean;
  /** Fewer players than the minimum: the numbers are hidden. */
  insufficient?: boolean;
  /** Minimum sample, from `sample.minimum`. */
  minimum?: number;
  children: ReactNode;
}

function Message({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Box role="status" sx={{ textAlign: "center", py: 8 }}>
      <Typography
        variant="h6"
        component="h2"
        sx={{ mb: 1, color: "text.primary" }}
      >
        {title}
      </Typography>
      <Typography sx={{ maxWidth: 520, mx: "auto", color: "text.secondary" }}>
        {children}
      </Typography>
      {action ? <Box sx={{ mt: 3 }}>{action}</Box> : null}
    </Box>
  );
}

/**
 * Loading, error, empty, insufficient sample and content in one place.
 * Ported from the Guardião without the "not linked" state, which the
 * middleware's onboarding gate now covers. Callers wrap only the data
 * region, so the filters stay mounted through an error.
 */
export function DashboardState({
  loading,
  error,
  onRetry,
  skeleton,
  empty = false,
  insufficient = false,
  minimum = 10,
  children,
}: DashboardStateProps) {
  if (loading) {
    if (skeleton) return <>{skeleton}</>;
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress size={32} aria-label="Carregando indicadores" />
      </Box>
    );
  }

  if (error) {
    if (error instanceof DashboardRequestError && error.status === 401) {
      return (
        <Message
          title="Sua sessão terminou"
          action={
            <Button variant="contained" href="/login?redirect=/institution">
              Entrar de novo
            </Button>
          }
        >
          Entre de novo para ver os indicadores.
        </Message>
      );
    }
    return (
      <Message
        title="Não foi possível carregar os indicadores"
        action={
          <Button variant="contained" onClick={onRetry}>
            Tentar de novo
          </Button>
        }
      >
        O servidor não respondeu. Tente de novo em alguns instantes.
      </Message>
    );
  }

  if (empty) {
    return (
      <Message title="Nenhuma partida no período">
        Ninguém jogou pelos links de convite da instituição neste recorte. Mude
        o período ou o grupo, ou compartilhe um link de convite.
      </Message>
    );
  }

  if (insufficient) {
    return (
      <Message title="Amostra insuficiente">
        Este recorte tem menos de {minimum} jogadores. Para não expor pessoas, o
        painel mostra os números a partir de {minimum}. Amplie o período ou
        escolha toda a instituição.
      </Message>
    );
  }

  return <>{children}</>;
}
