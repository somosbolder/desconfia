import type { NextRequest } from "next/server";
import { forwardDashboard } from "../proxy";

/**
 * Forwards GET /dashboard/benchmark to the back, the attempts of the
 * institution next to those of every player (#388). Same filters and token
 * as the metrics route.
 */
export async function GET(request: NextRequest): Promise<Response> {
  return forwardDashboard(request, "benchmark");
}
