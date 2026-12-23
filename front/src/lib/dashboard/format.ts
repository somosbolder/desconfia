/** Shown in place of a number the back could not compute, like 0/0. */
export const NO_DATA = "Sem dados";

/** Why a number is missing when the back hid a small sample. */
export const SMALL_SAMPLE = "Menos de 10 pessoas neste recorte";

export function formatCount(value: number | null): string {
  if (value === null) return NO_DATA;
  return value.toLocaleString("pt-BR");
}

/** Formats a 0 to 1 fraction as a whole percentage. */
export function formatRate(value: number | null): string {
  if (value === null) return NO_DATA;
  return `${Math.round(value * 100)}%`;
}

export function formatDecimal(value: number | null): string {
  if (value === null) return NO_DATA;
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

/** Formats a duration as "45 s", "4 min 12 s" or "1 h 05 min". */
export function formatDuration(ms: number | null): string {
  if (ms === null) return NO_DATA;
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds} s`;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (totalMinutes < 60) {
    return seconds === 0
      ? `${totalMinutes} min`
      : `${totalMinutes} min ${seconds} s`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} h ${String(minutes).padStart(2, "0")} min`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

/** `level_01` becomes "Fase 1". Anything else is shown as it came. */
export function phaseLabel(phase: string): string {
  const match = /^level_(\d{2})$/.exec(phase);
  return match ? `Fase ${Number(match[1])}` : phase;
}

/** `2026-11-18` becomes "18/11/2026". */
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-");
  return `${date}/${month}/${year}`;
}
