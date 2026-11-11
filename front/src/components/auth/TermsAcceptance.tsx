"use client";

import { Box, Checkbox, Link, Typography } from "@mui/material";
import { useId } from "react";
import { INSTITUTION_TERMS_PATH } from "@/lib/consent/institutionTerms";

interface TermsAcceptanceProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/**
 * The mandatory Terms of Use checkbox, shared by registration, onboarding
 * and re-acceptance so the wording cannot drift between them. The link opens
 * the terms in a new tab, so reading them never costs a half-filled form.
 *
 * Not `FormControlLabel`: a click anywhere inside a `<label>` toggles the
 * checkbox, so the link would also tick it. The label covers only the text.
 */
export function TermsAcceptance({
  checked,
  onChange,
  disabled = false,
}: TermsAcceptanceProps) {
  const checkboxId = useId();

  return (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      <Checkbox
        id={checkboxId}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        required
        slotProps={{
          input: { "aria-label": "Li e aceito os Termos de Uso" },
        }}
      />
      <Typography variant="body2">
        <Box component="label" htmlFor={checkboxId}>
          Li e aceito os{" "}
        </Box>
        <Link href={INSTITUTION_TERMS_PATH} target="_blank" rel="noopener">
          Termos de Uso
        </Link>
      </Typography>
    </Box>
  );
}
