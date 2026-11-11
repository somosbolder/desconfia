import { Alert, Box, Paper, Typography } from "@mui/material";
import { fetchAsInstitution } from "@/lib/institution/backend";

interface InstitutionProfile {
  email: string;
  institutionSlug: string | null;
  institutionName: string | null;
}

async function loadProfile(): Promise<InstitutionProfile | null> {
  try {
    const response = await fetchAsInstitution("/auth/institution/me");
    if (!response?.ok) return null;
    return (await response.json()) as InstitutionProfile;
  } catch {
    return null;
  }
}

/**
 * Minimal landing of the institutional dashboard. It reads the profile from
 * the back with the institution's own access token, which proves the whole
 * chain: NextAuth session, back token, JWT guard and tenancy. The metrics
 * cards come with #274.
 */
export default async function InstitutionHomePage() {
  const profile = await loadProfile();

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Painel da instituição
      </Typography>
      {profile ? (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" component="h2">
            {profile.institutionName}
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Identificador: {profile.institutionSlug}
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            E-mail: {profile.email}
          </Typography>
          <Typography sx={{ mt: 2 }}>
            Os números de uso do DesconfIA vão aparecer aqui.
          </Typography>
        </Paper>
      ) : (
        <Alert severity="error">
          Não foi possível carregar os dados da instituição. Recarregue a página
          ou entre de novo.
        </Alert>
      )}
    </Box>
  );
}
