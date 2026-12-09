import type {
  DashboardBenchmark,
  DashboardMetrics,
  DashboardQuery,
} from "./types";

/** Failed answer of the dashboard BFF, with its HTTP status. */
export class DashboardRequestError extends Error {
  constructor(readonly status: number) {
    super(`Dashboard request failed with status ${status}`);
    this.name = "DashboardRequestError";
  }
}

async function fetchDashboard<T>(
  route: "metrics" | "benchmark",
  query: DashboardQuery,
): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  const search = params.toString();
  const response = await fetch(
    `/api/institution/dashboard/${route}${search ? `?${search}` : ""}`,
    { cache: "no-store" },
  );
  if (!response.ok) throw new DashboardRequestError(response.status);
  return (await response.json()) as T;
}

/**
 * Reads the indicators through the same-origin BFF. The query carries only
 * filters: the BFF and the back take the institution from the session.
 */
export function fetchDashboardMetrics(
  query: DashboardQuery,
): Promise<DashboardMetrics> {
  return fetchDashboard("metrics", query);
}

/** Reads the retry comparison of #388, with the same filters. */
export function fetchDashboardBenchmark(
  query: DashboardQuery,
): Promise<DashboardBenchmark> {
  return fetchDashboard("benchmark", query);
}
