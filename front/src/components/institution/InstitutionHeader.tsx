"use client";

import { Button, Toolbar, Typography } from "@mui/material";
import { signOut, useSession } from "next-auth/react";

/** Top bar of the institutional dashboard, with the name and the logout. */
export default function InstitutionHeader() {
  const { data: session } = useSession();

  return (
    <Toolbar
      component="header"
      sx={{ gap: 2, borderBottom: 1, borderColor: "divider" }}
    >
      <Typography variant="h6" component="p" sx={{ flexGrow: 1 }}>
        DesconfIA · Painel da instituição
      </Typography>
      {session?.user?.institutionName ? (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {session.user.institutionName}
        </Typography>
      ) : null}
      <Button href="/institution/conta" size="small">
        Conta
      </Button>
      <Button
        variant="outlined"
        size="small"
        onClick={() => signOut({ callbackUrl: "/login" })}
      >
        Sair
      </Button>
    </Toolbar>
  );
}
