"use client";

import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";
import NextLink from "next/link";
import { type FormEvent, useState } from "react";
import { AuthPageShell } from "@/components/auth/AuthPageShell";

const REQUEST_ERROR = "Não foi possível enviar o pedido. Tente novamente.";
const TOO_MANY_ERROR =
  "Muitos pedidos com este e-mail. Aguarde um pouco e tente de novo.";

/**
 * First step of the password reset: the institution types its e-mail and
 * the back mails a link to /reset-password. The confirmation is the same
 * whether or not the address has an account.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/institution/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? TOO_MANY_ERROR : REQUEST_ERROR);
        return;
      }
      setSentTo(email);
    } catch {
      setError(REQUEST_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  const backToLogin = (
    <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
      <Link component={NextLink} href="/login">
        Voltar ao login
      </Link>
    </Typography>
  );

  if (sentTo) {
    return (
      <AuthPageShell title="Confira seu e-mail">
        <Alert severity="success">
          Se {sentTo} tiver uma conta no DesconfIA, enviamos um link para criar
          uma nova senha. Confira também a caixa de spam.
        </Alert>
        {backToLogin}
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title="Esqueci a senha"
      subtitle="Informe o e-mail da conta da instituição. Enviaremos um link para criar uma nova senha."
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TextField
          type="email"
          label="E-mail"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          Enviar link
        </Button>
      </Box>
      {backToLogin}
    </AuthPageShell>
  );
}
