import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface SectionProps {
  title: string;
  /** One line under the title, like how the block is computed. */
  description?: string;
  children: ReactNode;
}

/** Titled block of the dashboard. */
export function Section({ title, description, children }: SectionProps) {
  return (
    <Box component="section" aria-label={title} sx={{ mb: 5 }}>
      <Typography
        variant="h6"
        component="h2"
        sx={{ mb: description ? 0.5 : 2 }}
      >
        {title}
      </Typography>
      {description ? (
        <Typography variant="body2" sx={{ mb: 2, color: "text.secondary" }}>
          {description}
        </Typography>
      ) : null}
      {children}
    </Box>
  );
}
