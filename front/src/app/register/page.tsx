"use client";

import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";
import NextLink from "next/link";
import { type FormEvent, useState } from "react";
import { AuthPageShell } from "@/components/auth/AuthPageShell";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { TermsAcceptance } from "@/components/auth/TermsAcceptance";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/passwordPolicy";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";

const INSTITUTION_NAME_MAX_LENGTH = 100;

const REGISTER_ERROR =
  "Não foi possível concluir o cadastro. Confira os dados e tente novamente.";
const STALE_TERMS_ERROR =
  "Os Termos de Uso foram atualizados. Recarregue a página para ver a versão atual.";
const EMAIL_UNAVAILABLE_ERROR =
  "Não foi possível concluir o cadastro com este e-mail.";
const TOO_MANY_ERROR =
  "Muitas tentativas com este e-mail. Aguarde um pouco e tente de novo.";

/**
 * Institution registration: name, e-mail, password and the terms. The back
 * mails a confirmation link, and login waits for it, so a successful
 * registration ends on "check your e-mail". With the approval mode on, it
 * also says the Bolder releases the account after the confirmation (#382).
 * An e-mail that already has an
 * account gets an error that does not say whether the account is confirmed.
 * The slug is derived from the name by the back, so this form never asks
 * for it.
 */
export default function RegisterPage() {
  const [institutionName, setInstitutionName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  // The account waits for the Bolder's release after the confirmation.
  const [approvalRequired, setApprovalRequired] = useState(false);

  const passwordTooShort =
    password.length > 0 && password.length < PASSWORD_MIN_LENGTH;
  const confirmMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    // Enter in a field submits the form even with the button disabled.
    if (!termsAccepted) {
      setError("É necessário aceitar os Termos de Uso para se cadastrar.");
      return;
    }
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/institution/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName,
          email,
          password,
          termsAccepted,
          // The version on screen, so the stored record says which text the
          // institution accepted. The back refuses any other version.
          termsVersion: INSTITUTION_TERMS_VERSION,
        }),
      });
      if (!response.ok) {
        const detail = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(
          response.status === 429
            ? TOO_MANY_ERROR
            : detail?.error === "outdated_terms"
              ? STALE_TERMS_ERROR
              : detail?.error === "email_unavailable"
                ? EMAIL_UNAVAILABLE_ERROR
                : REGISTER_ERROR,
        );
        return;
      }

      const result = (await response.json().catch(() => null)) as {
        approvalRequired?: boolean;
      } | null;
      setApprovalRequired(result?.approvalRequired === true);
      setSentTo(email);
    } catch {
      setError(REGISTER_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <AuthPageShell title="Confira seu e-mail">
        {approvalRequired ? (
          <Alert severity="success">
            Enviamos um link de confirmação para {sentTo}. Abra o link para
            confirmar o e-mail. Confira também a caixa de spam. Depois da
            confirmação, a Bolder libera o acesso ao painel e avisa por e-mail.
          </Alert>
        ) : (
          <Alert severity="success">
            Enviamos um link de confirmação para {sentTo}. Abra o link para
            entrar no painel. Confira também a caixa de spam.
          </Alert>
        )}
        <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
          <Link component={NextLink} href="/login">
            Ir para o login
          </Link>
        </Typography>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title="Cadastrar instituição"
      subtitle="Crie a conta da instituição para acompanhar o uso do DesconfIA."
    >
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
          slotProps={{
            htmlInput: { minLength: 2, maxLength: INSTITUTION_NAME_MAX_LENGTH },
          }}
        />
        <TextField
          type="email"
          label="E-mail"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <TextField
          type="password"
          label="Senha"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
          label="Confirmar senha"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={confirmMismatch}
          helperText={confirmMismatch ? "As senhas não coincidem." : " "}
          required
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
          Cadastrar
        </Button>
        <GoogleSignInButton label="Cadastrar com Google" />
      </Box>
      <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
        A instituição já tem conta?{" "}
        <Link component={NextLink} href="/login">
          Entrar
        </Link>
      </Typography>
    </AuthPageShell>
  );
}
