"use client";

import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import { useSession } from "next-auth/react";
import { type FormEvent, useState } from "react";
import { TermsAcceptance } from "@/components/auth/TermsAcceptance";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";
import { hardNavigate } from "@/lib/hardNavigate";

const DASHBOARD_PATH = "/institution";
const SUBMIT_ERROR = "Não foi possível concluir o cadastro. Tente novamente.";

/**
 * One-time step for an institution account without a slug. Registration
 * already sets name and slug, so this page only shows up for an account
 * created some other way. The middleware sends such an account here from
 * every /institution route.
 */
export default function InstitutionOnboardingPage() {
  const { update } = useSession();
  const [institutionName, setInstitutionName] = useState("");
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
      const response = await fetch("/api/institution/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName,
          termsAccepted,
          termsVersion: INSTITUTION_TERMS_VERSION,
        }),
      });
      if (!response.ok) {
        setError(SUBMIT_ERROR);
        return;
      }
      const data = (await response.json()) as {
        institutionSlug: string;
        institutionName: string;
      };
      // The slug and the acceptance travel together: the middleware gates
      // on both, and a session with only one would bounce to the other form.
      await update({ ...data, termsAccepted: true }).catch(() => undefined);
      hardNavigate(DASHBOARD_PATH);
    } catch {
      setError(SUBMIT_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Box sx={{ maxWidth: 480, mx: "auto", mt: 4 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
        Complete o cadastro da instituição
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
        Informe o nome da instituição para acessar o painel.
      </Typography>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TextField
          label="Nome da instituição"
          value={institutionName}
          onChange={(e) => setInstitutionName(e.target.value)}
          required
          slotProps={{ htmlInput: { minLength: 2, maxLength: 100 } }}
        />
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
