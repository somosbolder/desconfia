"use client";

import { Box, Button, CircularProgress, Typography } from "@mui/material";
import { useSession } from "next-auth/react";
import type { ReactNode } from "react";

/**
 * Client-side companion of the middleware gate, ported from the gameplate.
 * The middleware already refuses a request without an institution session.
 * This guard covers a session that ends while the page is open, so the user
 * sees why and how to get back in instead of a broken page.
 */
export default function InstitutionGuard({
  children,
}: {
  children: ReactNode;
}) {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress aria-label="Carregando" />
      </Box>
    );
  }

  if (session?.user?.role !== "institution") {
    return (
      <Box sx={{ textAlign: "center", py: 8 }}>
        <Typography sx={{ mb: 2 }}>Sua sessão terminou.</Typography>
        <Button variant="contained" href="/login?redirect=/institution">
          Entrar de novo
        </Button>
      </Box>
    );
  }

  return <>{children}</>;
}
