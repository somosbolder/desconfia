"use client";

import { Alert, Box, Button, Typography } from "@mui/material";
import { useSession } from "next-auth/react";
import { type FormEvent, useState } from "react";
import { TermsAcceptance } from "@/components/auth/TermsAcceptance";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";
import { hardNavigate } from "@/lib/hardNavigate";

const DASHBOARD_PATH = "/institution";
const SUBMIT_ERROR = "Não foi possível registrar o aceite. Tente novamente.";
const STALE_VERSION_ERROR =
  "Os termos foram atualizados enquanto esta página estava aberta. Recarregue para ver a versão atual.";

/**
 * Blocking re-acceptance for an account whose acceptance a material
 * revision of the terms retired. The middleware sends such an account here
 * from every /institution route.
 */
export default function InstitutionTermsPage() {
  const { update } = useSession();
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!termsAccepted) {
      setError("É necessário aceitar os Termos de Uso para continuar.");
      return;
    }
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/institution/terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          termsAccepted: true,
          termsVersion: INSTITUTION_TERMS_VERSION,
        }),
      });
      if (!response.ok) {
        // 400 means this tab shows a version the back has replaced. Only a
        // reload helps.
        setError(response.status === 400 ? STALE_VERSION_ERROR : SUBMIT_ERROR);
        return;
      }
      // The session reads the acceptance from the back. update() needs an
      // argument to make NextAuth rerun the jwt callback, and the callback
      // ignores what the argument carries.
      await update({}).catch(() => undefined);
      hardNavigate(DASHBOARD_PATH);
    } catch {
      setError(SUBMIT_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Box sx={{ maxWidth: 560, mx: "auto", mt: 4 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
        Aceite os Termos de Uso
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
        Para continuar no painel, aceite a versão atual dos Termos de Uso.
      </Typography>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TermsAcceptance
          checked={termsAccepted}
          onChange={setTermsAccepted}
          disabled={isSubmitting}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting || !termsAccepted}
        >
          Continuar
        </Button>
      </Box>
    </Box>
  );
}
