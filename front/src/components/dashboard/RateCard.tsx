import {
  formatCount,
  formatRate,
  NO_DATA,
  SMALL_SAMPLE,
} from "@/lib/dashboard/format";
import { KPICard } from "./KPICard";

interface RateCardProps {
  title: string;
  /** Fraction from 0 to 1, or null when the denominator is 0. */
  rate: number | null;
  numerator: number | null;
  /** Omitted when the contract does not return it. */
  denominator?: number;
  /** Names what the numerator counts, like "pessoas". */
  unit?: string;
  description?: string;
  /** Fewer people than the minimum sample: the back hid the numbers. */
  insufficient?: boolean;
}

/**
 * A rate as a percentage with its numerator and denominator underneath, so
 * no number appears without its base. A null rate is a metric nobody has
 * generated yet, not 0%.
 */
export function RateCard({
  title,
  rate,
  numerator,
  denominator,
  unit = "pessoas",
  description,
  insufficient = false,
}: RateCardProps) {
  if (insufficient) {
    return (
      <KPICard
        title={title}
        value={NO_DATA}
        subtitle={SMALL_SAMPLE}
        description={description}
      />
    );
  }
  if (rate === null) {
    return (
      <KPICard
        title={title}
        value={NO_DATA}
        subtitle="Ninguém no denominador neste recorte"
        description={description}
      />
    );
  }

  const subtitle =
    denominator === undefined
      ? `${formatCount(numerator)} ${unit}`
      : `${formatCount(numerator)} de ${formatCount(denominator)} ${unit}`;

  return (
    <KPICard
      title={title}
      value={formatRate(rate)}
      subtitle={subtitle}
      description={description}
    />
  );
}
