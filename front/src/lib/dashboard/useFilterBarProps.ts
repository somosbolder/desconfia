import type { DateRange } from "./types";

/**
 * True once a `custom` range has both bounds filled in. Gates fetches so
 * picking "Personalizado" does not fire a request with empty dates.
 */
export function isDateRangeComplete(range: DateRange): boolean {
  return range.type !== "custom" || (range.start !== "" && range.end !== "");
}

/** `isDateRangeComplete` plus ordering: a range that ends before it starts is not fetched. */
export function isDateRangeValid(range: DateRange): boolean {
  if (!isDateRangeComplete(range)) return false;
  if (range.type !== "custom") return true;
  return range.start <= range.end;
}

/** Local calendar date as `YYYY-MM-DD`. */
function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 } as const;

/**
 * The `from` and `to` of the metrics query, both inclusive, in the
 * browser's calendar. "Últimos 7 dias" is today and the 6 days before it.
 */
export function dateRangeToQuery(
  range: DateRange,
  today: Date = new Date(),
): { from: string; to: string } {
  if (range.type === "custom") return { from: range.start, to: range.end };
  const from = new Date(today);
  from.setDate(from.getDate() - (RANGE_DAYS[range.type] - 1));
  return { from: toIsoDate(from), to: toIsoDate(today) };
}

const FILTER_BAR_VALUES: Record<DateRange["type"], string> = {
  "7d": "last-7-days",
  "30d": "last-30-days",
  "90d": "last-90-days",
  custom: "custom",
};

/** Bridges the typed `DateRange` state to FilterBar's string props. */
export function useFilterBarProps(
  dateRange: DateRange,
  setDateRange: (next: DateRange) => void,
) {
  return {
    dateRange: FILTER_BAR_VALUES[dateRange.type],
    onDateRangeChange: (value: string) => {
      if (value === "last-7-days") setDateRange({ type: "7d" });
      else if (value === "last-30-days") setDateRange({ type: "30d" });
      else if (value === "last-90-days") setDateRange({ type: "90d" });
      else if (value === "custom") {
        setDateRange({ type: "custom", start: "", end: "" });
      }
    },
    customFrom: dateRange.type === "custom" ? dateRange.start : "",
    customTo: dateRange.type === "custom" ? dateRange.end : "",
    customRangeError:
      dateRange.type === "custom" &&
      isDateRangeComplete(dateRange) &&
      !isDateRangeValid(dateRange)
        ? 'A data "De" deve ser anterior ou igual à data "Até".'
        : undefined,
    onCustomFromChange: (value: string) => {
      if (dateRange.type === "custom") {
        setDateRange({ ...dateRange, start: value });
      }
    },
    onCustomToChange: (value: string) => {
      if (dateRange.type === "custom") {
        setDateRange({ ...dateRange, end: value });
      }
    },
  };
}
