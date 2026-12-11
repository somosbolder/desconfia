import type { NextRequest } from "next/server";
import { forwardDashboard } from "../proxy";

/**
 * Forwards GET /dashboard/metrics to the back with the institution's own
 * access token. Replaces the Guardião's HogQL routes under /api/edital: the
 * dashboard reads only the back, never PostHog.
 */
export async function GET(request: NextRequest): Promise<Response> {
  return forwardDashboard(request, "metrics");
}
