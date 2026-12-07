"use client";

import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { type FormEvent, Suspense, useState } from "react";
import { AuthPageShell } from "@/components/auth/AuthPageShell";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { ResendVerification } from "@/components/auth/ResendVerification";
import { safeRedirectTarget } from "@/lib/auth/safeRedirect";
import { hardNavigate } from "@/lib/hardNavigate";

const INVALID_CREDENTIALS_ERROR = "E-mail ou senha inválidos.";
const UNAVAILABLE_ERROR = "Serviço indisponível, tente de novo em instantes.";
const TOO_MANY_ERROR = "Muitas tentativas, aguarde alguns minutos.";
const PENDING_APPROVAL_ERROR =
  "A conta aguarda a liberação da Bolder. Você recebe um e-mail quando o acesso ao painel for liberado.";

/** The `code` a CredentialsSignin from auth.ts carries, as a message. */
function signInErrorMessage(code: string | undefined): string {
  if (code === "unavailable") return UNAVAILABLE_ERROR;
  if (code === "too_many_requests") return TOO_MANY_ERROR;
  if (code === "account_pending_approval") return PENDING_APPROVAL_ERROR;
  return INVALID_CREDENTIALS_ERROR;
}

/** Errors NextAuth sends back to this page in ?error= after a Google login. */
function googleError(code: string | null): string | null {
  if (!code) return null;
  if (code === "email_in_use") {
    return "Este e-mail já é usado por outro tipo de conta e não pode entrar no painel.";
  }
  if (code === "account_pending_approval") return PENDING_APPROVAL_ERROR;
  return "Não foi possível entrar com o Google. Tente novamente.";
}

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectError = googleError(searchParams.get("error"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set when the password was right but the e-mail is not confirmed yet.
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setUnverifiedEmail(null);
    setIsSubmitting(true);
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (result?.code === "email_not_verified") {
        setUnverifiedEmail(email);
        return;
      }
      if (!result || result.error) {
        setError(signInErrorMessage(result?.code));
        return;
      }
      // Full navigation so the middleware reads the new session cookie.
      hardNavigate(safeRedirectTarget(searchParams.get("redirect")));
    } catch {
      setError("Não foi possível entrar. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthPageShell
      title="Entrar"
      subtitle="Acesse o painel da sua instituição."
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        {searchParams.get("conta") === "excluida" ? (
          <Alert severity="success">
            A conta e os dados da instituição foram excluídos.
          </Alert>
        ) : null}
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Link
          component={NextLink}
          href="/forgot-password"
          variant="body2"
          sx={{ alignSelf: "flex-end" }}
        >
          Esqueci a senha
        </Link>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          Entrar
        </Button>
      </Box>
      <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
        {redirectError && !error ? (
          <Alert severity="error">{redirectError}</Alert>
        ) : null}
        <GoogleSignInButton
          redirectTo={safeRedirectTarget(searchParams.get("redirect"))}
        />
      </Box>
      {unverifiedEmail ? (
        <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
          <Alert severity="warning">
            Confirme o e-mail antes de entrar. Enviamos o link para{" "}
            {unverifiedEmail} no cadastro.
          </Alert>
          <ResendVerification email={unverifiedEmail} />
        </Box>
      ) : null}
      <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
        A instituição ainda não tem conta?{" "}
        <Link component={NextLink} href="/register">
          Cadastre-se
        </Link>
      </Typography>
    </AuthPageShell>
  );
}

/** Institution login. Players never log in: the game needs no account. */
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
