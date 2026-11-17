"use client";

import { Alert, Box, Button, TextField } from "@mui/material";
import { type FormEvent, useState } from "react";

const REQUEST_ERROR = "Não foi possível reenviar o e-mail. Tente novamente.";
const TOO_MANY_ERROR =
  "Muitos pedidos com este e-mail. Aguarde um pouco e tente de novo.";

/**
 * Asks for a new e-mail confirmation link. With `email` it is a single
 * button, as on the login page after the back said the e-mail is not
 * confirmed. Without it, it asks for the address first.
 */
export function ResendVerification({ email }: { email?: string }) {
  const [typedEmail, setTypedEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const target = email ?? typedEmail;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch(
        "/api/institution/email-verification/request",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: target }),
        },
      );
      if (!response.ok) {
        setError(response.status === 429 ? TOO_MANY_ERROR : REQUEST_ERROR);
        return;
      }
      setSent(true);
    } catch {
      setError(REQUEST_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (sent) {
    return (
      <Alert severity="success">
        Se {target} tiver uma conta esperando confirmação, enviamos um novo
        link. Confira também a caixa de spam.
      </Alert>
    );
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: "flex", flexDirection: "column", gap: 2 }}
    >
      {email ? null : (
        <TextField
          type="email"
          label="E-mail"
          autoComplete="email"
          value={typedEmail}
          onChange={(e) => setTypedEmail(e.target.value)}
          required
        />
      )}
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Button type="submit" variant="outlined" disabled={isSubmitting}>
        Reenviar e-mail de confirmação
      </Button>
    </Box>
  );
}
