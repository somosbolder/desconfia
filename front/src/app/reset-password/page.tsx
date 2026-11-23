"use client";

import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState } from "react";
import { AuthPageShell } from "@/components/auth/AuthPageShell";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/passwordPolicy";

const INVALID_LINK_ERROR =
  "Este link é inválido, já foi usado ou expirou. Peça um novo.";
const RESET_ERROR = "Não foi possível trocar a senha. Tente novamente.";

function NavLink({ href, children }: { href: string; children: string }) {
  return (
    <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
      <Link component={NextLink} href={href}>
        {children}
      </Link>
    </Typography>
  );
}

function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [done, setDone] = useState(false);

  const passwordTooShort =
    newPassword.length > 0 && newPassword.length < PASSWORD_MIN_LENGTH;
  const confirmMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/institution/password-reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      if (!response.ok) {
        const detail = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (detail?.error === "invalid_link") {
          setLinkInvalid(true);
          return;
        }
        setError(RESET_ERROR);
        return;
      }
      setDone(true);
    } catch {
      setError(RESET_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!token || linkInvalid) {
    return (
      <AuthPageShell title="Link inválido">
        <Alert severity="error">{INVALID_LINK_ERROR}</Alert>
        <NavLink href="/forgot-password">Pedir um novo link</NavLink>
      </AuthPageShell>
    );
  }

  if (done) {
    return (
      <AuthPageShell title="Senha atualizada">
        <Alert severity="success">
          Pronto. Entre com a nova senha. As sessões abertas com a senha antiga
          serão encerradas.
        </Alert>
        <NavLink href="/login">Ir para o login</NavLink>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title="Criar nova senha"
      subtitle="Escolha a nova senha da conta da instituição."
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TextField
          type="password"
          label="Nova senha"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          error={passwordTooShort}
          helperText={`Use de ${PASSWORD_MIN_LENGTH} a ${PASSWORD_MAX_LENGTH} caracteres.`}
          required
          slotProps={{
            htmlInput: {
              minLength: PASSWORD_MIN_LENGTH,
              maxLength: PASSWORD_MAX_LENGTH,
            },
          }}
        />
        <TextField
          type="password"
          label="Confirmar nova senha"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={confirmMismatch}
          helperText={confirmMismatch ? "As senhas não coincidem." : " "}
          required
          slotProps={{
            htmlInput: {
              minLength: PASSWORD_MIN_LENGTH,
              maxLength: PASSWORD_MAX_LENGTH,
            },
          }}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          Salvar nova senha
        </Button>
      </Box>
      <NavLink href="/login">Voltar ao login</NavLink>
    </AuthPageShell>
  );
}

/**
 * Second step of the password reset, opened from the e-mail link. No
 * session: whoever opens it is, by definition, not logged in.
 */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
