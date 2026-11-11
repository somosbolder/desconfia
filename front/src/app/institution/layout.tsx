"use client";

import { Box, Button, Toolbar, Typography } from "@mui/material";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import type { ReactNode } from "react";
import InstitutionGuard from "@/components/auth/InstitutionGuard";

function InstitutionHeader() {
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

/**
 * Shell of every /institution route. The root layout pins `body` to the
 * viewport for the Phaser canvas, so this layout owns its scroll container.
 */
export default function InstitutionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SessionProvider>
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          overflowY: "auto",
          bgcolor: "background.default",
        }}
      >
        <InstitutionGuard>
          <InstitutionHeader />
          <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
            {children}
          </Box>
        </InstitutionGuard>
      </Box>
    </SessionProvider>
  );
}
