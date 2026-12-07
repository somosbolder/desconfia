import { Card, CardContent, Typography } from "@mui/material";

interface KPICardProps {
  title: string;
  value: string;
  /** Free-text line under the value, like the numerator and denominator. */
  subtitle?: string;
  /** One line explaining how the indicator is computed. */
  description?: string;
}

/**
 * One indicator in a card. Ported from the Guardião without the target
 * chip: the DesconfIA contract defines no official thresholds.
 */
export function KPICard({ title, value, subtitle, description }: KPICardProps) {
  return (
    <Card component="section" aria-label={title} sx={{ height: "100%" }}>
      <CardContent sx={{ p: 3 }}>
        <Typography
          variant="body2"
          component="h3"
          sx={{ fontWeight: 600, color: "text.secondary" }}
        >
          {title}
        </Typography>
        <Typography
          variant="h4"
          component="p"
          sx={{ mt: 1, fontWeight: 700, color: "text.primary" }}
        >
          {value}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" sx={{ mt: 0.5, color: "text.secondary" }}>
            {subtitle}
          </Typography>
        ) : null}
        {description ? (
          <Typography
            variant="caption"
            component="p"
            sx={{ mt: 2, color: "text.secondary" }}
          >
            {description}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}
