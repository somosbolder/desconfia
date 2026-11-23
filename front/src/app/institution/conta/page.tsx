"use client";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
  Typography,
} from "@mui/material";
import { signOut } from "next-auth/react";
import { type FormEvent, useState } from "react";

const ERRORS: Record<string, string> = {
  invalid_password: "Senha incorreta.",
  too_many_requests: "Muitas tentativas. Aguarde alguns minutos.",
};
const GENERIC_ERROR =
  "Não foi possível excluir a conta agora. Tente de novo em instantes.";

/**
 * Account page of the institution. For now it holds only the deletion,
 * which asks for the password again and erases the account, the invite
 * links and every game event of the institution.
 */
export default function InstitutionAccountPage() {
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!confirmed || password.length === 0) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/institution/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.status === 204) {
        await signOut({ callbackUrl: "/login?conta=excluida" });
        return;
      }
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(ERRORS[body?.error ?? ""] ?? GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Box sx={{ maxWidth: 560, mx: "auto", mt: 4 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 3 }}>
        Conta
      </Typography>
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        Excluir conta
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
        A exclusão apaga a conta, os links de convite e todos os dados de jogo
        da instituição. Não dá para desfazer.
      </Typography>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TextField
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isSubmitting}
          required
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              disabled={isSubmitting}
            />
          }
          label="Entendo que os dados da instituição serão apagados"
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Button
          type="submit"
          variant="contained"
          color="error"
          disabled={isSubmitting || !confirmed || password.length === 0}
        >
          Excluir conta
        </Button>
      </Box>
    </Box>
  );
}
