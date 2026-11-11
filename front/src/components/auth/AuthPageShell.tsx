import { Box, Paper, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface AuthPageShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Centered card shared by the institution's login, registration, onboarding
 * and terms pages. The root layout pins `body` to the viewport for the
 * Phaser canvas, so this shell owns its own scroll container.
 */
export function AuthPageShell({
  title,
  subtitle,
  children,
}: AuthPageShellProps) {
  return (
    <Box
      component="main"
      sx={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        bgcolor: "background.default",
        display: "flex",
        alignItems: "safe center",
        justifyContent: "center",
        px: 2,
        py: 6,
      }}
    >
      <Paper sx={{ width: "100%", maxWidth: 440, p: { xs: 3, sm: 5 } }}>
        <Typography
          variant="overline"
          component="p"
          sx={{ color: "text.secondary" }}
        >
          DesconfIA · Painel da instituição
        </Typography>
        <Typography variant="h5" component="h1" sx={{ mb: subtitle ? 1 : 3 }}>
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
            {subtitle}
          </Typography>
        ) : null}
        {children}
      </Paper>
    </Box>
  );
}
