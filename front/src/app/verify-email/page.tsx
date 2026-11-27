"use client";

import { Alert, CircularProgress, Link, Typography } from "@mui/material";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AuthPageShell } from "@/components/auth/AuthPageShell";
import { ResendVerification } from "@/components/auth/ResendVerification";

type Status =
  | "verifying"
  | "verified"
  | "pending_approval"
  | "invalid_link"
  | "error";

function VerifyEmail() {
  const token = useSearchParams().get("token");
  const [status, setStatus] = useState<Status>(
    token ? "verifying" : "invalid_link",
  );
  // The link is single-use. React runs effects twice in development, and a
  // second request would spend nothing and answer "invalid link".
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    fetch("/api/institution/email-verification/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        if (response.ok) {
          const result = (await response.json().catch(() => null)) as {
            approvalRequired?: boolean;
          } | null;
          setStatus(
            result?.approvalRequired === true ? "pending_approval" : "verified",
          );
          return;
        }
        const detail = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setStatus(detail?.error === "invalid_link" ? "invalid_link" : "error");
      })
      .catch(() => setStatus("error"));
  }, [token]);

  const toLogin = (
    <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
      <Link component={NextLink} href="/login">
        Ir para o login
      </Link>
    </Typography>
  );

  if (status === "verifying") {
    return (
      <AuthPageShell title="Confirmando e-mail">
        <CircularProgress aria-label="Confirmando" sx={{ mx: "auto" }} />
      </AuthPageShell>
    );
  }

  if (status === "verified") {
    return (
      <AuthPageShell title="E-mail confirmado">
        <Alert severity="success">
          Pronto. A conta da instituição já pode entrar no painel.
        </Alert>
        {toLogin}
      </AuthPageShell>
    );
  }

  if (status === "pending_approval") {
    return (
      <AuthPageShell title="E-mail confirmado">
        <Alert severity="success">
          Pronto. Agora a Bolder libera o acesso da instituição ao painel. Você
          recebe um e-mail quando a conta for liberada.
        </Alert>
        {toLogin}
      </AuthPageShell>
    );
  }

  if (status === "error") {
    return (
      <AuthPageShell title="Confirmação de e-mail">
        <Alert severity="error">
          Não foi possível confirmar o e-mail agora. Abra o link de novo em
          alguns minutos.
        </Alert>
        {toLogin}
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title="Link inválido"
      subtitle="Este link é inválido, já foi usado ou expirou. Se o e-mail ainda não foi confirmado, peça um novo."
    >
      <ResendVerification />
      {toLogin}
    </AuthPageShell>
  );
}

/** Opened from the link in the confirmation e-mail sent at registration. */
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmail />
    </Suspense>
  );
}
