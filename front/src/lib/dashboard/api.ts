import type { DashboardMetrics, DashboardQuery } from "./types";

/** Failed answer of the dashboard BFF, with its HTTP status. */
export class DashboardRequestError extends Error {
  constructor(readonly status: number) {
    super(`Dashboard request failed with status ${status}`);
    this.name = "DashboardRequestError";
  }
}

/**
 * Reads the indicators through the same-origin BFF. The query carries only
 * filters: the BFF and the back take the institution from the session.
 */
export async function fetchDashboardMetrics(
  query: DashboardQuery,
): Promise<DashboardMetrics> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  const search = params.toString();
  const response = await fetch(
    `/api/institution/dashboard/metrics${search ? `?${search}` : ""}`,
    { cache: "no-store" },
  );
  if (!response.ok) throw new DashboardRequestError(response.status);
  return (await response.json()) as DashboardMetrics;
}
