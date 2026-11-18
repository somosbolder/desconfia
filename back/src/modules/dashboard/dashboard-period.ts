import { BadRequestException } from "@nestjs/common";
import {
  DASHBOARD_TIME_ZONE,
  DEFAULT_PERIOD_DAYS,
} from "./dashboard.constants";

export interface DashboardPeriod {
  /** First day, `YYYY-MM-DD`, inclusive. */
  from: string;
  /** Last day, `YYYY-MM-DD`, inclusive. */
  to: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in the dashboard time zone, as `YYYY-MM-DD`. */
export function todayIn(now: Date, timeZone = DASHBOARD_TIME_ZONE): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function isCalendarDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The period of a dashboard request. Without dates, the last 30 days up to
 * today. `to` defaults to today, and `from` to the first day of a 30-day
 * window that ends on `to`, both inclusive. Refuses a
 * date that does not exist, such as 2026-02-30, and a `from` after `to`.
 */
export function resolvePeriod(
  query: { from?: string; to?: string },
  now: Date,
): DashboardPeriod {
  for (const value of [query.from, query.to]) {
    if (value !== undefined && !isCalendarDate(value)) {
      throw new BadRequestException(`Invalid date: ${value}`);
    }
  }
  const span = DEFAULT_PERIOD_DAYS - 1;
  const to = query.to ?? todayIn(now);
  const from = query.from ?? addDays(to, -span);
  if (from > to) {
    throw new BadRequestException("from must not be after to");
  }
  return { from, to };
}
