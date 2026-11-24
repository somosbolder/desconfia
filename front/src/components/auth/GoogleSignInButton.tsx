"use client";

import { Button } from "@mui/material";
import { getProviders, signIn } from "next-auth/react";
import { useEffect, useState } from "react";

/**
 * "Continue with Google". Renders nothing while the server has no Google
 * credentials, so a contributor without them sees only the password form.
 * A new account lands on onboarding, which asks for the institution name
 * and the terms; `institutionGate.ts` sends it there.
 */
export function GoogleSignInButton({
  label = "Entrar com Google",
  redirectTo = "/institution",
}: {
  label?: string;
  redirectTo?: string;
}) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    getProviders()
      .then((providers) => {
        if (active) setEnabled(Boolean(providers?.google));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!enabled) return null;
  return (
    <Button variant="outlined" onClick={() => signIn("google", { redirectTo })}>
      {label}
    </Button>
  );
}
