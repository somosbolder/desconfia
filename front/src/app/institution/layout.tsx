import { Box } from "@mui/material";
import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { auth } from "@/auth";
import InstitutionGuard from "@/components/auth/InstitutionGuard";
import InstitutionHeader from "@/components/institution/InstitutionHeader";

/**
 * Shell of every /institution route. It reads the session on the server and
 * hands it to SessionProvider, so the guard and the header render with it
 * at once instead of waiting for `/api/auth/session`. The root layout pins
 * `body` to the viewport for the Phaser canvas, so this layout owns its
 * scroll container.
 */
export default async function InstitutionLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();

  return (
    <SessionProvider session={session}>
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
