import { Alert, Box, Link, Typography } from "@mui/material";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";

export const metadata: Metadata = {
  title: "Termos de Uso · DesconfIA",
  description: "Termos de Uso do painel da instituição no DesconfIA.",
};

function formatVersion(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ mt: 4 }}>
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

/**
 * Public Terms of Use of the institutional dashboard. The text is not
 * defined yet: every section is a placeholder until product and legal write
 * it. Do not fill in legal content here without their approval. Outside the
 * middleware matcher, so reading it needs no session.
 */
const PLACEHOLDER_SECTIONS = ["Seção 1", "Seção 2", "Seção 3"];

export default function TermsOfUsePage() {
  return (
    <Box
      component="main"
      sx={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        bgcolor: "background.default",
        px: 3,
        py: 6,
      }}
    >
      <Box
        component="article"
        sx={{ maxWidth: 760, mx: "auto", lineHeight: 1.7 }}
      >
        <Typography variant="h4" component="h1">
          Termos de Uso
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Painel da instituição · Versão{" "}
          {formatVersion(INSTITUTION_TERMS_VERSION)}
        </Typography>

        <Alert severity="warning" sx={{ mt: 3 }}>
          Texto provisório. O conteúdo dos Termos de Uso ainda não foi definido.
        </Alert>

        {PLACEHOLDER_SECTIONS.map((title) => (
          <Section key={title} title={title}>
            <Typography sx={{ mb: 2, color: "text.secondary" }}>
              [Texto a definir]
            </Typography>
          </Section>
        ))}

        <Typography sx={{ mt: 6 }}>
          <Link href="/">Voltar ao início</Link>
        </Typography>
      </Box>
    </Box>
  );
}
